<?php

namespace App\Services;

use App\Exceptions\EntitlementDeniedException;
use App\Models\CreditLot;
use App\Models\CreditPack;
use App\Models\PaymentTransaction;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\SubscriptionEvent;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;
use RuntimeException;

class BillingService
{
    public function __construct(
        protected RazorpayService $razorpay,
        protected PlanCatalogService $catalog,
        protected SubscriptionService $subscriptions,
        protected CreditLedgerService $ledger,
        protected EntitlementService $entitlements,
        protected WorkspaceService $workspaces
    ) {}

    /**
     * Explicit, configurable tax breakdown (does not invent GST inclusion).
     *
     * @return array{subtotal_paise: int, tax_paise: int, total_paise: int, tax_mode: string, tax_label: string}
     */
    public function calculateTaxBreakdown(int $pricePaise): array
    {
        $mode = (string) config('credits.tax.mode', 'excluded_pending_review');
        $rateBps = max(0, (int) config('credits.tax.rate_bps', 0));
        $label = (string) config('credits.tax.label', 'Taxes not yet configured (pending GST review)');

        if ($mode === 'exclusive' && $rateBps > 0) {
            $tax = (int) round(($pricePaise * $rateBps) / 10000);
            return [
                'subtotal_paise' => $pricePaise,
                'tax_paise' => $tax,
                'total_paise' => $pricePaise + $tax,
                'tax_mode' => $mode,
                'tax_label' => $label,
            ];
        }

        if ($mode === 'inclusive' && $rateBps > 0) {
            $base = (int) round(($pricePaise * 10000) / (10000 + $rateBps));
            return [
                'subtotal_paise' => $base,
                'tax_paise' => $pricePaise - $base,
                'total_paise' => $pricePaise,
                'tax_mode' => $mode,
                'tax_label' => $label,
            ];
        }

        return [
            'subtotal_paise' => $pricePaise,
            'tax_paise' => 0,
            'total_paise' => $pricePaise,
            'tax_mode' => $mode,
            'tax_label' => $label,
        ];
    }

    public function assertBillingAuthority(Workspace $workspace, User $actor): void
    {
        // Only owner controls billing on personal workspace; owner controls agency billing.
        if (!$this->workspaces->hasAtLeastRole($actor, $workspace, WorkspaceMember::ROLE_OWNER)) {
            throw new EntitlementDeniedException(
                'billing_manage',
                'Only the workspace owner can manage subscriptions, checkouts, and payment actions.'
            );
        }
    }

    /**
     * Initiate a Razorpay Test Mode recurring subscription checkout.
     */
    public function initiateSubscriptionCheckout(
        Workspace $workspace,
        User $actor,
        string $planCode,
        string $interval,
        ?string $clientIdempotencyKey = null
    ): array {
        $this->assertBillingAuthority($workspace, $actor);

        if ($this->razorpay->isLiveModeBlocked()) {
            throw new RuntimeException('Live payment mode is disabled for Screen 08. Configure RAZORPAY_MODE=test.');
        }
        if (!$this->razorpay->isConfigured()) {
            throw new RuntimeException('Test checkout not configured: add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment.');
        }

        $normalizedInterval = $interval === 'annual' ? 'annual' : 'monthly';
        $plan = $this->catalog->findByCode($planCode);
        if (!$plan || !$plan->is_active || $plan->code === 'free') {
            throw new InvalidArgumentException('Please choose an eligible paid subscription plan.');
        }
        if (!$plan->is_purchasable) {
            throw new InvalidArgumentException('This plan is not currently enabled for checkout.');
        }

        $pricePaise = $normalizedInterval === 'annual' ? $plan->annual_price_paise : $plan->price_paise;
        if ($pricePaise === null || $pricePaise <= 0) {
            throw new InvalidArgumentException('Selected plan interval does not have an approved price configured.');
        }

        $providerPlanId = $this->razorpay->getPlanId($plan->code, $normalizedInterval);
        if (!$providerPlanId) {
            throw new RuntimeException(
                "Test checkout not configured: missing Razorpay plan ID for {$plan->name} ({$normalizedInterval})."
            );
        }

        $idemKey = $clientIdempotencyKey && trim($clientIdempotencyKey) !== ''
            ? 'sub_checkout:' . $workspace->id . ':' . trim($clientIdempotencyKey)
            : 'sub_checkout:' . $workspace->id . ':' . $plan->code . ':' . $normalizedInterval . ':' . Str::uuid();

        // Check existing pending transaction with same idempotency key
        $existingIdem = PaymentTransaction::where('idempotency_key', $idemKey)->first();
        if ($existingIdem && $existingIdem->provider_subscription_id) {
            return $this->buildSubscriptionCheckoutPayload($existingIdem, $plan, $actor);
        }

        // Prevent duplicate pending checkouts created in the last 10 minutes
        $activePending = PaymentTransaction::where('workspace_id', $workspace->id)
            ->where('type', PaymentTransaction::TYPE_SUBSCRIPTION)
            ->where('plan_id', $plan->id)
            ->where('billing_interval', $normalizedInterval)
            ->whereIn('status', [PaymentTransaction::STATUS_CHECKOUT_CREATED, PaymentTransaction::STATUS_PENDING])
            ->whereNotNull('provider_subscription_id')
            ->where('created_at', '>=', now()->utc()->subMinutes(10))
            ->latest('id')
            ->first();

        if ($activePending) {
            return $this->buildSubscriptionCheckoutPayload($activePending, $plan, $actor);
        }

        // Verify provider plan currency & amount consistency BEFORE creating subscription
        $remotePlan = $this->razorpay->fetchPlan($providerPlanId);
        $remoteAmount = (int) ($remotePlan['item']['amount'] ?? 0);
        $remoteCurrency = strtoupper((string) ($remotePlan['item']['currency'] ?? ''));
        $tax = $this->calculateTaxBreakdown($pricePaise);

        if ($remoteCurrency !== 'INR' || $remoteAmount !== $tax['total_paise']) {
            throw new RuntimeException(
                "Razorpay plan mismatch: expected INR {$tax['total_paise']} paise, provider plan has {$remoteCurrency} {$remoteAmount} paise."
            );
        }

        $sub = $this->subscriptions->ensureWorkspaceSubscription($workspace, $actor);

        $tx = PaymentTransaction::create([
            'workspace_id' => $workspace->id,
            'user_id' => $actor->id,
            'subscription_id' => $sub->id,
            'plan_id' => $plan->id,
            'type' => PaymentTransaction::TYPE_SUBSCRIPTION,
            'provider' => 'razorpay',
            'provider_mode' => $this->razorpay->getMode(),
            'provider_plan_id' => $providerPlanId,
            'billing_interval' => $normalizedInterval,
            'idempotency_key' => $idemKey,
            'subtotal_paise' => $tax['subtotal_paise'],
            'tax_paise' => $tax['tax_paise'],
            'amount_paise' => $tax['total_paise'],
            'currency' => 'INR',
            'status' => PaymentTransaction::STATUS_PENDING,
            'item_snapshot' => [
                'plan_code' => $plan->code,
                'plan_name' => $plan->name,
                'billing_interval' => $normalizedInterval,
                'monthly_credits' => $plan->monthly_credits,
                'project_limit' => $plan->project_limit,
                'published_site_limit' => $plan->published_site_limit,
                'custom_domain_limit' => $plan->custom_domain_limit,
                'seat_limit' => $plan->seat_limit,
                'tax_mode' => $tax['tax_mode'],
                'tax_label' => $tax['tax_label'],
            ],
        ]);

        $totalCount = (int) config("razorpay.total_count.{$normalizedInterval}", 120);
        try {
            $remoteSub = $this->razorpay->createSubscription($providerPlanId, $totalCount, [
                'workspace_id' => (string) $workspace->id,
                'payment_transaction_id' => (string) $tx->id,
                'plan_code' => $plan->code,
                'billing_interval' => $normalizedInterval,
            ]);
        } catch (\Throwable $e) {
            $tx->update([
                'status' => PaymentTransaction::STATUS_FAILED,
                'error_description' => substr($e->getMessage(), 0, 250),
            ]);
            throw $e;
        }

        $providerSubId = (string) ($remoteSub['id'] ?? '');
        if ($providerSubId === '') {
            $tx->update(['status' => PaymentTransaction::STATUS_FAILED, 'error_description' => 'Provider returned empty subscription ID.']);
            throw new RuntimeException('Payment provider did not return a subscription ID.');
        }

        $tx->update([
            'provider_subscription_id' => $providerSubId,
            'status' => PaymentTransaction::STATUS_CHECKOUT_CREATED,
        ]);

        return $this->buildSubscriptionCheckoutPayload($tx->fresh(), $plan, $actor);
    }

    protected function buildSubscriptionCheckoutPayload(PaymentTransaction $tx, Plan $plan, User $actor): array
    {
        return [
            'payment_transaction_id' => $tx->id,
            'key_id' => $this->razorpay->getKeyId(),
            'subscription_id' => $tx->provider_subscription_id,
            'name' => 'KREVIORA',
            'description' => "{$plan->name} ({$tx->billing_interval})",
            'amount_paise' => $tx->amount_paise,
            'currency' => $tx->currency,
            'prefill' => [
                'name' => $actor->name,
                'email' => $actor->email,
            ],
            'verify_url' => route('billing.checkout.subscription.verify'),
            'status' => 'checkout_created',
        ];
    }

    /**
     * Verify browser callback signature for a subscription checkout against the
     * server-stored provider_subscription_id and fetch authoritative state.
     *
     * Note: Callback verification does NOT grant final paid entitlements blindly;
     * it records verification_pending or syncs only authoritative provider active state.
     */
    public function verifySubscriptionCallback(
        Workspace $workspace,
        User $actor,
        int $paymentTransactionId,
        string $paymentId,
        string $signature
    ): PaymentTransaction {
        $this->assertBillingAuthority($workspace, $actor);

        $tx = PaymentTransaction::where('id', $paymentTransactionId)
            ->where('workspace_id', $workspace->id)
            ->where('type', PaymentTransaction::TYPE_SUBSCRIPTION)
            ->firstOrFail();

        if (!$tx->provider_subscription_id) {
            throw new InvalidArgumentException('No server-side subscription reference found for this transaction.');
        }

        if (!$this->razorpay->verifySubscriptionPaymentSignature($paymentId, $tx->provider_subscription_id, $signature)) {
            $tx->update([
                'error_code' => 'INVALID_SIGNATURE',
                'error_description' => 'Subscription checkout signature verification failed.',
            ]);
            throw new InvalidArgumentException('Invalid payment signature. Verification rejected.');
        }

        $tx->update([
            'provider_payment_id' => $paymentId,
            'verified_at' => now()->utc(),
            'status' => PaymentTransaction::STATUS_VERIFICATION_PENDING,
        ]);

        // Fetch authoritative provider state (webhook remains the durable lifecycle source)
        $remoteSub = $this->razorpay->fetchSubscription($tx->provider_subscription_id);
        $this->syncWorkspaceSubscriptionFromProvider($workspace, $tx, $remoteSub, $paymentId);

        return $tx->fresh();
    }

    /**
     * Initiate a Razorpay Orders API checkout for a one-time credit top-up pack.
     */
    public function initiateCreditTopUpCheckout(
        Workspace $workspace,
        User $actor,
        string $packCode,
        ?string $clientIdempotencyKey = null
    ): array {
        $this->assertBillingAuthority($workspace, $actor);
        $this->entitlements->assert($workspace, 'buy_credit_pack');

        if ($this->razorpay->isLiveModeBlocked()) {
            throw new RuntimeException('Live payment mode is disabled for Screen 08.');
        }
        if (!$this->razorpay->isConfigured()) {
            throw new RuntimeException('Test checkout not configured: add Razorpay Test Mode API credentials.');
        }

        $pack = $this->catalog->findPackByCode($packCode);
        if (!$pack || !$pack->is_active || !$pack->is_purchasable) {
            throw new InvalidArgumentException('Selected credit pack is not currently available for checkout.');
        }
        if ($pack->price_paise === null || $pack->price_paise <= 0) {
            throw new InvalidArgumentException('Credit pack does not have a valid configured price.');
        }

        $tax = $this->calculateTaxBreakdown($pack->price_paise);
        $idemKey = $clientIdempotencyKey && trim($clientIdempotencyKey) !== ''
            ? 'topup:' . $workspace->id . ':' . trim($clientIdempotencyKey)
            : 'topup:' . $workspace->id . ':' . $pack->code . ':' . Str::uuid();

        $existing = PaymentTransaction::where('idempotency_key', $idemKey)->first();
        if ($existing && $existing->provider_order_id) {
            return $this->buildOrderCheckoutPayload($existing, $pack, $actor);
        }

        $tx = PaymentTransaction::create([
            'workspace_id' => $workspace->id,
            'user_id' => $actor->id,
            'credit_pack_id' => $pack->id,
            'type' => PaymentTransaction::TYPE_CREDIT_TOPUP,
            'provider' => 'razorpay',
            'provider_mode' => $this->razorpay->getMode(),
            'idempotency_key' => $idemKey,
            'subtotal_paise' => $tax['subtotal_paise'],
            'tax_paise' => $tax['tax_paise'],
            'amount_paise' => $tax['total_paise'],
            'currency' => 'INR',
            'status' => PaymentTransaction::STATUS_PENDING,
            'item_snapshot' => [
                'pack_code' => $pack->code,
                'pack_name' => $pack->name,
                'credits' => $pack->credits,
                'expiry_months' => $pack->expiry_months,
                'is_test_only' => (bool) $pack->is_test_only,
                'tax_mode' => $tax['tax_mode'],
                'tax_label' => $tax['tax_label'],
            ],
        ]);

        try {
            $order = $this->razorpay->createOrder($tax['total_paise'], 'INR', "krev_tx_{$tx->id}", [
                'workspace_id' => (string) $workspace->id,
                'payment_transaction_id' => (string) $tx->id,
                'pack_code' => $pack->code,
            ]);
        } catch (\Throwable $e) {
            $tx->update([
                'status' => PaymentTransaction::STATUS_FAILED,
                'error_description' => substr($e->getMessage(), 0, 250),
            ]);
            throw $e;
        }

        $orderId = (string) ($order['id'] ?? '');
        if ($orderId === '') {
            $tx->update(['status' => PaymentTransaction::STATUS_FAILED, 'error_description' => 'Provider returned empty order ID.']);
            throw new RuntimeException('Payment provider did not return an order ID.');
        }

        $tx->update([
            'provider_order_id' => $orderId,
            'status' => PaymentTransaction::STATUS_CHECKOUT_CREATED,
        ]);

        return $this->buildOrderCheckoutPayload($tx->fresh(), $pack, $actor);
    }

    protected function buildOrderCheckoutPayload(PaymentTransaction $tx, CreditPack $pack, User $actor): array
    {
        return [
            'payment_transaction_id' => $tx->id,
            'key_id' => $this->razorpay->getKeyId(),
            'order_id' => $tx->provider_order_id,
            'amount_paise' => $tx->amount_paise,
            'currency' => $tx->currency,
            'name' => 'KREVIORA',
            'description' => "{$pack->name} ({$pack->credits} AI credits)",
            'prefill' => [
                'name' => $actor->name,
                'email' => $actor->email,
            ],
            'verify_url' => route('billing.checkout.topup.verify'),
            'status' => 'checkout_created',
        ];
    }

    /**
     * Verify Standard Checkout signature against server-stored provider_order_id.
     * Grants credits ONLY when authoritative payment status === 'captured' and amount/currency match.
     */
    public function verifyCreditTopUpCallback(
        Workspace $workspace,
        User $actor,
        int $paymentTransactionId,
        string $paymentId,
        string $signature
    ): PaymentTransaction {
        $this->assertBillingAuthority($workspace, $actor);

        $tx = PaymentTransaction::where('id', $paymentTransactionId)
            ->where('workspace_id', $workspace->id)
            ->where('type', PaymentTransaction::TYPE_CREDIT_TOPUP)
            ->firstOrFail();

        if (!$tx->provider_order_id) {
            throw new InvalidArgumentException('No server-side order reference found for this purchase.');
        }

        if (!$this->razorpay->verifyOrderPaymentSignature($tx->provider_order_id, $paymentId, $signature)) {
            $tx->update([
                'error_code' => 'INVALID_SIGNATURE',
                'error_description' => 'Order payment signature verification failed.',
            ]);
            throw new InvalidArgumentException('Invalid payment signature. Verification rejected.');
        }

        $tx->update([
            'provider_payment_id' => $paymentId,
            'verified_at' => now()->utc(),
            'status' => PaymentTransaction::STATUS_VERIFICATION_PENDING,
        ]);

        // Confirm authoritative payment state from Razorpay (captured only!)
        $payment = $this->razorpay->fetchPayment($paymentId);
        $remoteStatus = strtolower((string) ($payment['status'] ?? ''));
        $remoteOrderId = (string) ($payment['order_id'] ?? '');
        $remoteAmount = (int) ($payment['amount'] ?? 0);
        $remoteCurrency = strtoupper((string) ($payment['currency'] ?? ''));

        if ($remoteOrderId !== $tx->provider_order_id || $remoteAmount !== $tx->amount_paise || $remoteCurrency !== strtoupper($tx->currency)) {
            $tx->update([
                'status' => PaymentTransaction::STATUS_FAILED,
                'error_code' => 'AMOUNT_OR_ORDER_MISMATCH',
                'error_description' => 'Provider payment details did not match server-stored order.',
            ]);
            throw new RuntimeException('Payment details mismatch detected. Credits were not granted.');
        }

        if ($remoteStatus === 'captured') {
            $this->fulfillCapturedTopUp($tx, $paymentId, $payment);
        } elseif ($remoteStatus === 'authorized') {
            $tx->update(['status' => PaymentTransaction::STATUS_AUTHORIZED]);
        } elseif ($remoteStatus === 'failed') {
            $tx->update([
                'status' => PaymentTransaction::STATUS_FAILED,
                'error_code' => (string) ($payment['error_code'] ?? 'PAYMENT_FAILED'),
                'error_description' => (string) ($payment['error_description'] ?? 'Payment failed.'),
            ]);
        }

        return $tx->fresh();
    }

    /**
     * Atomically and idempotently fulfill a captured top-up credit order.
     */
    public function fulfillCapturedTopUp(PaymentTransaction $tx, string $paymentId, array $paymentEntity = []): bool
    {
        return DB::transaction(function () use ($tx, $paymentId, $paymentEntity) {
            $locked = PaymentTransaction::where('id', $tx->id)->lockForUpdate()->firstOrFail();

            if ($locked->status === PaymentTransaction::STATUS_PAID && CreditLot::where('payment_transaction_id', $locked->id)->exists()) {
                return false; // Already fulfilled idempotently
            }

            $snapshot = $locked->item_snapshot ?? [];
            $credits = (int) ($snapshot['credits'] ?? 0);
            $expiryMonths = max(1, (int) ($snapshot['expiry_months'] ?? config('credits.topup_expiry_months', 12)));
            $packCode = (string) ($snapshot['pack_code'] ?? 'topup');
            $packName = (string) ($snapshot['pack_name'] ?? 'Credit Top-Up');

            if ($credits <= 0) {
                return false;
            }

            $workspace = Workspace::findOrFail($locked->workspace_id);
            $expiresAt = CarbonImmutable::now('UTC')->addMonthsNoOverflow($expiryMonths);

            $this->ledger->grantPurchasedLot(
                $workspace,
                $locked,
                $credits,
                $packCode,
                $expiresAt,
                "Purchased {$packName} ({$credits} credits)",
                $locked->user,
                ['provider_payment_id' => $paymentId, 'expiry_months' => $expiryMonths]
            );

            $locked->update([
                'provider_payment_id' => $paymentId,
                'status' => PaymentTransaction::STATUS_PAID,
                'paid_at' => now()->utc(),
                'verified_at' => $locked->verified_at ?? now()->utc(),
                'error_code' => null,
                'error_description' => null,
            ]);

            return true;
        });
    }

    /**
     * Schedule a downgrade to take effect at the next renewal boundary (never deletes resources).
     */
    public function scheduleDowngrade(Workspace $workspace, User $actor, string $targetPlanCode, string $interval = 'monthly'): Subscription
    {
        $this->assertBillingAuthority($workspace, $actor);

        $sub = $this->subscriptions->ensureWorkspaceSubscription($workspace, $actor);
        $target = $this->catalog->findByCode($targetPlanCode);
        if (!$target || !$target->is_active) {
            throw new InvalidArgumentException('Selected target plan was not found.');
        }
        if ($target->id === $sub->plan_id) {
            throw new InvalidArgumentException('Workspace is already on that plan.');
        }

        $sub->update([
            'pending_plan_id' => $target->id,
            'pending_billing_interval' => $interval === 'annual' ? 'annual' : 'monthly',
        ]);

        SubscriptionEvent::create([
            'subscription_id' => $sub->id,
            'workspace_id' => $workspace->id,
            'actor_user_id' => $actor->id,
            'event_type' => 'downgrade_scheduled',
            'from_plan_id' => $sub->plan_id,
            'to_plan_id' => $target->id,
            'metadata' => [
                'effective_at' => $sub->current_period_end?->toIso8601String(),
                'target_interval' => $interval,
            ],
            'created_at' => now()->utc(),
        ]);

        return $sub->fresh(['plan', 'pendingPlan']);
    }

    /**
     * Sync internal workspace subscription from authoritative Razorpay subscription payload.
     */
    public function syncWorkspaceSubscriptionFromProvider(
        Workspace $workspace,
        ?PaymentTransaction $tx,
        array $remoteSub,
        ?string $paymentId = null
    ): Subscription {
        $providerStatus = strtolower((string) ($remoteSub['status'] ?? ''));
        $providerSubId = (string) ($remoteSub['id'] ?? ($tx?->provider_subscription_id ?? ''));

        $mappedStatus = match ($providerStatus) {
            'created' => Subscription::STATUS_PENDING_CHECKOUT,
            'authenticated' => Subscription::STATUS_AUTH_PENDING,
            'active' => Subscription::STATUS_ACTIVE,
            'pending' => Subscription::STATUS_GRACE_PERIOD,
            'halted' => Subscription::STATUS_HALTED,
            'paused' => Subscription::STATUS_PAUSED,
            'cancelled' => Subscription::STATUS_CANCELLED,
            'completed' => Subscription::STATUS_COMPLETED,
            'expired' => Subscription::STATUS_EXPIRED,
            default => Subscription::STATUS_PENDING,
        };

        return DB::transaction(function () use ($workspace, $tx, $remoteSub, $providerStatus, $providerSubId, $mappedStatus, $paymentId) {
            $sub = Subscription::where('workspace_id', $workspace->id)->lockForUpdate()->latest('id')->first();
            if (!$sub) {
                $sub = $this->subscriptions->ensureWorkspaceSubscription($workspace);
            }

            $updates = [
                'provider' => 'razorpay',
                'external_provider' => 'razorpay',
                'external_subscription_id' => $providerSubId ?: $sub->external_subscription_id,
                'provider_plan_id' => $remoteSub['plan_id'] ?? $sub->provider_plan_id,
                'provider_status' => $providerStatus ?: $sub->provider_status,
                'last_synced_at' => now()->utc(),
            ];

            if (!empty($remoteSub['current_start'])) {
                $updates['current_period_start'] = CarbonImmutable::createFromTimestampUTC((int) $remoteSub['current_start']);
            }
            if (!empty($remoteSub['current_end'])) {
                $updates['current_period_end'] = CarbonImmutable::createFromTimestampUTC((int) $remoteSub['current_end']);
            }

            if ($mappedStatus === Subscription::STATUS_ACTIVE) {
                $updates['status'] = Subscription::STATUS_ACTIVE;
                $updates['grace_period_ends_at'] = null;
                if ($tx?->plan_id) {
                    $targetPlan = Plan::find($tx->plan_id);
                    if ($targetPlan) {
                        $updates['plan_id'] = $targetPlan->id;
                        $updates['billing_interval'] = $tx->billing_interval ?: $sub->billing_interval;
                        $updates['plan_snapshot'] = $tx->item_snapshot;
                    }
                }
                if ($tx) {
                    $tx->update([
                        'status' => PaymentTransaction::STATUS_PAID,
                        'paid_at' => $tx->paid_at ?? now()->utc(),
                        'provider_payment_id' => $paymentId ?: $tx->provider_payment_id,
                    ]);
                }
            } elseif ($mappedStatus === Subscription::STATUS_GRACE_PERIOD) {
                $graceDays = max(1, (int) config('credits.grace_period_days', 7));
                $updates['status'] = Subscription::STATUS_GRACE_PERIOD;
                $updates['grace_period_ends_at'] = $sub->grace_period_ends_at ?? now()->utc()->addDays($graceDays);
            } elseif (in_array($mappedStatus, [Subscription::STATUS_HALTED, Subscription::STATUS_PAUSED, Subscription::STATUS_CANCELLED, Subscription::STATUS_COMPLETED, Subscription::STATUS_EXPIRED, Subscription::STATUS_AUTH_PENDING], true)) {
                $updates['status'] = $mappedStatus;
                if ($mappedStatus === Subscription::STATUS_CANCELLED) {
                    $updates['cancelled_at'] = $sub->cancelled_at ?? now()->utc();
                }
            }

            $sub->update($updates);

            // Grant included cycle credits idempotently when active
            if ($mappedStatus === Subscription::STATUS_ACTIVE && !empty($updates['current_period_start'])) {
                $plan = $sub->fresh('plan')->plan;
                if ($plan && ($plan->monthly_credits ?? 0) > 0) {
                    $this->ledger->applyMonthlyRenewal(
                        $workspace,
                        $sub,
                        $updates['current_period_start'] instanceof CarbonImmutable
                            ? $updates['current_period_start']
                            : CarbonImmutable::parse((string) $updates['current_period_start'], 'UTC'),
                        (int) $plan->monthly_credits,
                        (bool) $plan->rollover_enabled
                    );
                }
            }

            SubscriptionEvent::create([
                'subscription_id' => $sub->id,
                'workspace_id' => $workspace->id,
                'event_type' => "provider_sync_{$providerStatus}",
                'to_plan_id' => $sub->plan_id,
                'metadata' => ['provider_status' => $providerStatus, 'provider_subscription_id' => $providerSubId],
                'created_at' => now()->utc(),
            ]);

            return $sub->fresh(['plan']);
        });
    }
}
