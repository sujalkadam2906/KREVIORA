<?php

namespace App\Services;

use App\Models\Plan;
use App\Models\Subscription;
use App\Models\SubscriptionEvent;
use App\Models\User;
use App\Models\Workspace;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class SubscriptionService
{
    public function __construct(
        protected PlanCatalogService $catalog,
        protected CreditLedgerService $ledger
    ) {}

    public function ensureWorkspaceSubscription(Workspace $workspace, ?User $actor = null): Subscription
    {
        $sub = Subscription::where('workspace_id', $workspace->id)->latest('id')->first();
        if ($sub) {
            return $this->syncPeriodAndLazyRenewal($workspace, $sub);
        }

        $freePlan = $this->catalog->getFreePlan();

        return $this->provisionSubscriptionForPlan($workspace, $freePlan, $actor);
    }

    public function provisionSubscriptionForPlan(Workspace $workspace, Plan $plan, ?User $actor = null): Subscription
    {
        return DB::transaction(function () use ($workspace, $plan, $actor) {
            $existing = Subscription::where('workspace_id', $workspace->id)->latest('id')->first();
            if ($existing) {
                return $existing;
            }

            $now = CarbonImmutable::now('UTC');
            $anchorDay = (int) $now->day;
            $periodEnd = $this->advancePeriodByMonths($now, 1, $anchorDay);

            $sub = Subscription::create([
                'workspace_id' => $workspace->id,
                'plan_id' => $plan->id,
                'status' => Subscription::STATUS_ACTIVE,
                'billing_interval' => $plan->billing_interval ?: 'monthly',
                'starts_at' => $now,
                'current_period_start' => $now,
                'current_period_end' => $periodEnd,
                'billing_anchor_day' => $anchorDay,
                'cancel_at_period_end' => false,
                'plan_snapshot' => [
                    'code' => $plan->code,
                    'name' => $plan->name,
                    'monthly_credits' => $plan->monthly_credits,
                    'project_limit' => $plan->project_limit,
                    'published_site_limit' => $plan->published_site_limit,
                    'custom_domain_limit' => $plan->custom_domain_limit,
                    'seat_limit' => $plan->seat_limit,
                ],
            ]);

            SubscriptionEvent::create([
                'subscription_id' => $sub->id,
                'workspace_id' => $workspace->id,
                'actor_user_id' => $actor?->id,
                'event_type' => 'subscription_created',
                'to_plan_id' => $plan->id,
                'metadata' => ['plan_code' => $plan->code],
                'created_at' => $now,
            ]);

            $allocation = (int) ($plan->monthly_credits ?? 0);
            $account = $this->ledger->ensureAccount($workspace);
            $this->ledger->grant(
                $workspace,
                $allocation,
                "initial_grant:{$sub->id}",
                'subscription_initial',
                (string) $sub->id,
                "Initial {$plan->name} credit allocation",
                $actor,
                ['plan_code' => $plan->code, 'period_start' => $now->toIso8601String()]
            );
            $account->update(['last_renewed_period_start' => $now]);

            return $sub;
        });
    }

    public function advancePeriodByMonths(CarbonImmutable $start, int $months, int $anchorDay): CarbonImmutable
    {
        $targetMonth = $start->startOfMonth()->addMonthsNoOverflow($months);
        $clampedDay = min(max(1, $anchorDay), $targetMonth->daysInMonth);

        return $targetMonth->setDate($targetMonth->year, $targetMonth->month, $clampedDay)
            ->setTime($start->hour, $start->minute, $start->second);
    }

    /**
     * Lazily & idempotently evaluate billing periods, grace-period expiry,
     * scheduled downgrades, cancellation expiry, and monthly credit resets.
     */
    public function syncPeriodAndLazyRenewal(Workspace $workspace, ?Subscription $sub = null): Subscription
    {
        $sub = $sub ?? Subscription::where('workspace_id', $workspace->id)->latest('id')->first();
        if (!$sub) {
            return $this->ensureWorkspaceSubscription($workspace);
        }

        $now = CarbonImmutable::now('UTC');

        // Handle expired grace period -> revert to Free Starter safely without deleting resources
        if ($sub->status === Subscription::STATUS_GRACE_PERIOD && $sub->grace_period_ends_at && $now->gte($sub->grace_period_ends_at)) {
            $freePlan = $this->catalog->getFreePlan();
            return $this->assignPlan($workspace, $freePlan, null, 'grace_expired_reverted_free');
        }

        if (!in_array($sub->status, [Subscription::STATUS_ACTIVE, Subscription::STATUS_CANCELLED], true)) {
            return $sub;
        }

        $periodEnd = CarbonImmutable::instance($sub->current_period_end)->utc();
        if ($now->lt($periodEnd)) {
            return $sub;
        }

        return DB::transaction(function () use ($workspace, $sub, $now) {
            $lockedSub = Subscription::where('id', $sub->id)->lockForUpdate()->firstOrFail();
            $lockedSub->loadMissing(['plan', 'pendingPlan']);
            $periodStart = CarbonImmutable::instance($lockedSub->current_period_start)->utc();
            $periodEnd = CarbonImmutable::instance($lockedSub->current_period_end)->utc();

            if ($now->lt($periodEnd)) {
                return $lockedSub;
            }

            // Cancellation scheduled -> expire cleanly (never delete existing sites/projects)
            if ($lockedSub->cancel_at_period_end || $lockedSub->status === Subscription::STATUS_CANCELLED) {
                $lockedSub->update([
                    'status' => Subscription::STATUS_EXPIRED,
                    'ends_at' => $periodEnd,
                ]);

                SubscriptionEvent::create([
                    'subscription_id' => $lockedSub->id,
                    'workspace_id' => $workspace->id,
                    'event_type' => 'subscription_expired',
                    'from_plan_id' => $lockedSub->plan_id,
                    'metadata' => ['ended_at' => $periodEnd->toIso8601String()],
                    'created_at' => $now,
                ]);

                $account = $this->ledger->ensureAccount($workspace);
                if (!($lockedSub->plan?->rollover_enabled ?? false) && $account->available_credits > 0) {
                    $this->ledger->applyMonthlyRenewal($workspace, $lockedSub, $periodEnd, 0, false);
                }

                return $lockedSub->fresh(['plan']);
            }

            // Apply scheduled downgrade at the renewal boundary
            if ($lockedSub->pending_plan_id && $lockedSub->pendingPlan) {
                $targetPlan = $lockedSub->pendingPlan;
                $nextInterval = $lockedSub->pending_billing_interval ?: 'monthly';
                $months = $nextInterval === 'annual' ? 12 : 1;
                $anchorDay = (int) ($lockedSub->billing_anchor_day ?: $periodStart->day);
                $newEnd = $this->advancePeriodByMonths($periodEnd, $months, $anchorDay);

                $lockedSub->update([
                    'plan_id' => $targetPlan->id,
                    'billing_interval' => $nextInterval,
                    'pending_plan_id' => null,
                    'pending_billing_interval' => null,
                    'current_period_start' => $periodEnd,
                    'current_period_end' => $newEnd,
                ]);

                $this->ledger->applyMonthlyRenewal(
                    $workspace,
                    $lockedSub,
                    $periodEnd,
                    (int) ($targetPlan->monthly_credits ?? 0),
                    (bool) $targetPlan->rollover_enabled
                );

                SubscriptionEvent::create([
                    'subscription_id' => $lockedSub->id,
                    'workspace_id' => $workspace->id,
                    'event_type' => 'scheduled_downgrade_applied',
                    'to_plan_id' => $targetPlan->id,
                    'created_at' => $now,
                ]);

                return $lockedSub->fresh(['plan']);
            }

            // For non-provider Free Starter (or local monthly cycle), advance period lazily
            $anchorDay = (int) ($lockedSub->billing_anchor_day ?: $periodStart->day);
            $approxMonths = max(1, (int) floor($periodStart->diffInDays($now) / 31));
            $candidateStart = $this->advancePeriodByMonths($periodStart, $approxMonths - 1, $anchorDay);
            $candidateEnd = $this->advancePeriodByMonths($periodStart, $approxMonths, $anchorDay);

            while ($now->gte($candidateEnd)) {
                $approxMonths++;
                $candidateStart = $candidateEnd;
                $candidateEnd = $this->advancePeriodByMonths($periodStart, $approxMonths, $anchorDay);
            }

            $lockedSub->update([
                'current_period_start' => $candidateStart,
                'current_period_end' => $candidateEnd,
            ]);

            $plan = $lockedSub->plan;
            $allocation = (int) ($plan?->monthly_credits ?? 0);
            $rollover = (bool) ($plan?->rollover_enabled ?? false);

            $this->ledger->applyMonthlyRenewal($workspace, $lockedSub, $candidateStart, $allocation, $rollover);

            SubscriptionEvent::create([
                'subscription_id' => $lockedSub->id,
                'workspace_id' => $workspace->id,
                'event_type' => 'period_renewed',
                'to_plan_id' => $lockedSub->plan_id,
                'metadata' => [
                    'period_start' => $candidateStart->toIso8601String(),
                    'period_end' => $candidateEnd->toIso8601String(),
                    'credits_granted' => $allocation,
                ],
                'created_at' => $now,
            ]);

            return $lockedSub->fresh(['plan']);
        });
    }

    public function scheduleCancellation(Workspace $workspace, User $actor): Subscription
    {
        $sub = $this->ensureWorkspaceSubscription($workspace, $actor);
        if ($sub->plan?->code === 'free') {
            throw new InvalidArgumentException('The Free Starter plan does not require cancellation.');
        }
        if ($sub->status === Subscription::STATUS_EXPIRED) {
            throw new InvalidArgumentException('This subscription has already expired.');
        }

        // Sync cancellation intent with Razorpay if this subscription is provider-backed
        if ($sub->provider === 'razorpay' && $sub->external_subscription_id) {
            $razorpay = app(RazorpayService::class);
            if ($razorpay->isConfigured()) {
                $razorpay->cancelSubscription($sub->external_subscription_id, true);
            }
        }

        $sub->update([
            'cancel_at_period_end' => true,
            'cancelled_at' => now()->utc(),
        ]);

        SubscriptionEvent::create([
            'subscription_id' => $sub->id,
            'workspace_id' => $workspace->id,
            'actor_user_id' => $actor->id,
            'event_type' => 'cancellation_scheduled',
            'from_plan_id' => $sub->plan_id,
            'metadata' => ['effective_at' => $sub->current_period_end?->toIso8601String()],
            'created_at' => now()->utc(),
        ]);

        return $sub->fresh(['plan']);
    }

    public function resumeCancellation(Workspace $workspace, User $actor): Subscription
    {
        $sub = $this->ensureWorkspaceSubscription($workspace, $actor);
        if (!$sub->cancel_at_period_end || $sub->status === Subscription::STATUS_EXPIRED) {
            throw new InvalidArgumentException('No scheduled cancellation is active to resume.');
        }
        if ($sub->provider === 'razorpay' && $sub->external_subscription_id) {
            throw new InvalidArgumentException('Provider-scheduled cancellations must be re-subscribed after the current period ends.');
        }

        $sub->update([
            'cancel_at_period_end' => false,
            'cancelled_at' => null,
        ]);

        SubscriptionEvent::create([
            'subscription_id' => $sub->id,
            'workspace_id' => $workspace->id,
            'actor_user_id' => $actor->id,
            'event_type' => 'cancellation_resumed',
            'to_plan_id' => $sub->plan_id,
            'created_at' => now()->utc(),
        ]);

        return $sub->fresh(['plan']);
    }

    public function switchToFreeOrPurchasablePlan(Workspace $workspace, Plan $targetPlan, User $actor): Subscription
    {
        if (!$targetPlan->is_active) {
            throw new InvalidArgumentException('Selected plan is not active.');
        }

        if ($targetPlan->price_paise === null || $targetPlan->price_paise > 0) {
            throw new InvalidArgumentException(
                'Paid plans require verified Razorpay Test Mode checkout and cannot be activated directly.'
            );
        }

        return $this->assignPlan($workspace, $targetPlan, $actor, 'self_serve_free_switch');
    }

    public function assignPlan(Workspace $workspace, Plan $targetPlan, ?User $actor = null, string $reason = 'plan_assigned'): Subscription
    {
        return DB::transaction(function () use ($workspace, $targetPlan, $actor, $reason) {
            $current = $this->ensureWorkspaceSubscription($workspace, $actor);
            $previousPlanId = $current->plan_id;

            $now = CarbonImmutable::now('UTC');
            $anchorDay = (int) $now->day;
            $periodEnd = $this->advancePeriodByMonths($now, 1, $anchorDay);

            $current->update([
                'plan_id' => $targetPlan->id,
                'pending_plan_id' => null,
                'pending_billing_interval' => null,
                'status' => Subscription::STATUS_ACTIVE,
                'current_period_start' => $now,
                'current_period_end' => $periodEnd,
                'billing_anchor_day' => $anchorDay,
                'cancel_at_period_end' => false,
                'cancelled_at' => null,
                'grace_period_ends_at' => null,
                'ends_at' => null,
                'provider' => null,
                'external_provider' => null,
                'external_subscription_id' => null,
                'provider_plan_id' => null,
                'provider_status' => null,
                'plan_snapshot' => [
                    'code' => $targetPlan->code,
                    'name' => $targetPlan->name,
                    'monthly_credits' => $targetPlan->monthly_credits,
                    'project_limit' => $targetPlan->project_limit,
                    'published_site_limit' => $targetPlan->published_site_limit,
                    'custom_domain_limit' => $targetPlan->custom_domain_limit,
                    'seat_limit' => $targetPlan->seat_limit,
                ],
            ]);

            SubscriptionEvent::create([
                'subscription_id' => $current->id,
                'workspace_id' => $workspace->id,
                'actor_user_id' => $actor?->id,
                'event_type' => $reason,
                'from_plan_id' => $previousPlanId,
                'to_plan_id' => $targetPlan->id,
                'metadata' => ['plan_code' => $targetPlan->code],
                'created_at' => $now,
            ]);

            $allocation = (int) ($targetPlan->monthly_credits ?? 0);
            if ($allocation > 0) {
                $this->ledger->applyMonthlyRenewal(
                    $workspace,
                    $current,
                    $now,
                    $allocation,
                    (bool) $targetPlan->rollover_enabled
                );
            }

            return $current->fresh(['plan']);
        });
    }
}
