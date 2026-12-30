<?php

namespace App\Services;

use App\Models\CreditLot;
use App\Models\PaymentTransaction;
use App\Models\Subscription;
use App\Models\WebhookEvent;
use App\Models\Workspace;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class RazorpayWebhookService
{
    public function __construct(
        protected RazorpayService $razorpay,
        protected BillingService $billing,
        protected CreditLedgerService $ledger
    ) {}

    /**
     * Handle an incoming Razorpay webhook strictly using the raw request body
     * for HMAC-SHA256 verification and unique DB event ID deduplication.
     *
     * @return array{http_status: int, status: string, message: string}
     */
    public function handleRaw(string $rawBody, string $signature, ?string $eventIdHeader): array
    {
        if (!$this->razorpay->hasWebhookSecret()) {
            return [
                'http_status' => 503,
                'status' => 'webhook_not_configured',
                'message' => 'Webhook signing secret is not configured.',
            ];
        }

        if (!$this->razorpay->verifyWebhookSignature($rawBody, $signature)) {
            Log::warning('Rejected Razorpay webhook with invalid signature.');
            return [
                'http_status' => 400,
                'status' => 'invalid_signature',
                'message' => 'Invalid webhook signature.',
            ];
        }

        $decoded = json_decode($rawBody, true);
        if (!is_array($decoded) || empty($decoded['event'])) {
            return [
                'http_status' => 400,
                'status' => 'malformed_payload',
                'message' => 'Webhook payload is invalid.',
            ];
        }

        $eventType = (string) $decoded['event'];
        $eventId = $eventIdHeader && trim($eventIdHeader) !== ''
            ? trim($eventIdHeader)
            : 'sha256:' . hash('sha256', $rawBody);

        $entityId = $this->extractPrimaryEntityId($decoded);

        // Durable inbox insert (enforces uniqueness at DB level!)
        try {
            $event = WebhookEvent::create([
                'provider' => 'razorpay',
                'event_id' => $eventId,
                'event_type' => $eventType,
                'provider_entity_id' => $entityId,
                'signature_valid' => true,
                'processing_status' => WebhookEvent::STATUS_PROCESSING,
                'attempts' => 1,
                'payload_sanitized' => $this->sanitizePayload($decoded),
                'received_at' => now()->utc(),
            ]);
        } catch (QueryException) {
            $existing = WebhookEvent::where('event_id', $eventId)->first();
            if ($existing && $existing->processing_status === WebhookEvent::STATUS_PROCESSED) {
                return [
                    'http_status' => 200,
                    'status' => 'duplicate_ignored',
                    'message' => 'Event already processed.',
                ];
            }
            if ($existing && $existing->processing_status === WebhookEvent::STATUS_PROCESSING) {
                return [
                    'http_status' => 200,
                    'status' => 'already_processing',
                    'message' => 'Event is currently being processed.',
                ];
            }
            if (!$existing) {
                return [
                    'http_status' => 500,
                    'status' => 'persistence_error',
                    'message' => 'Could not persist webhook event.',
                ];
            }
            $event = $existing;
            $event->update([
                'processing_status' => WebhookEvent::STATUS_PROCESSING,
                'attempts' => $event->attempts + 1,
                'error_message' => null,
            ]);
        }

        try {
            $this->dispatchEvent($eventType, $decoded);

            $event->update([
                'processing_status' => WebhookEvent::STATUS_PROCESSED,
                'processed_at' => now()->utc(),
                'error_message' => null,
            ]);

            return [
                'http_status' => 200,
                'status' => 'processed',
                'message' => "Processed {$eventType}.",
            ];
        } catch (Throwable $e) {
            Log::error('Razorpay webhook processing failed', [
                'event_id' => $eventId,
                'event_type' => $eventType,
                'error' => $e->getMessage(),
            ]);

            $event->update([
                'processing_status' => WebhookEvent::STATUS_FAILED,
                'error_message' => substr($e->getMessage(), 0, 480),
            ]);

            return [
                'http_status' => 500,
                'status' => 'processing_failed',
                'message' => 'Webhook handler failed and will be retried.',
            ];
        }
    }

    protected function dispatchEvent(string $eventType, array $payload): void
    {
        $paymentEntity = $payload['payload']['payment']['entity'] ?? [];
        $orderEntity = $payload['payload']['order']['entity'] ?? [];
        $subEntity = $payload['payload']['subscription']['entity'] ?? [];
        $refundEntity = $payload['payload']['refund']['entity'] ?? [];

        match ($eventType) {
            'payment.authorized' => $this->handlePaymentAuthorized($paymentEntity),
            'payment.captured', 'order.paid' => $this->handlePaymentCaptured($paymentEntity, $orderEntity),
            'payment.failed' => $this->handlePaymentFailed($paymentEntity),
            'refund.created', 'refund.processed' => $this->handleRefund($refundEntity, $paymentEntity),
            'subscription.authenticated',
            'subscription.activated',
            'subscription.charged',
            'subscription.pending',
            'subscription.halted',
            'subscription.cancelled',
            'subscription.paused',
            'subscription.resumed',
            'subscription.completed',
            'subscription.updated' => $this->handleSubscriptionEvent($subEntity, $paymentEntity),
            default => null, // Unknown events are recorded cleanly and acknowledged 200
        };
    }

    protected function handlePaymentAuthorized(array $payment): void
    {
        $orderId = (string) ($payment['order_id'] ?? '');
        $paymentId = (string) ($payment['id'] ?? '');
        if ($orderId === '') {
            return;
        }

        // Do NOT grant credits for authorized-only payments!
        PaymentTransaction::where('provider_order_id', $orderId)
            ->whereNotIn('status', [PaymentTransaction::STATUS_PAID, PaymentTransaction::STATUS_REFUNDED])
            ->update([
                'provider_payment_id' => $paymentId ?: null,
                'status' => PaymentTransaction::STATUS_AUTHORIZED,
            ]);
    }

    protected function handlePaymentCaptured(array $payment, array $order): void
    {
        $orderId = (string) ($payment['order_id'] ?? ($order['id'] ?? ''));
        $paymentId = (string) ($payment['id'] ?? '');
        if ($orderId === '' || $paymentId === '') {
            return;
        }

        $tx = PaymentTransaction::where('provider_order_id', $orderId)->first();
        if (!$tx || $tx->type !== PaymentTransaction::TYPE_CREDIT_TOPUP) {
            return;
        }

        $amount = (int) ($payment['amount'] ?? 0);
        $currency = strtoupper((string) ($payment['currency'] ?? ''));
        if ($amount !== $tx->amount_paise || $currency !== strtoupper($tx->currency)) {
            $tx->update([
                'status' => PaymentTransaction::STATUS_FAILED,
                'error_code' => 'WEBHOOK_AMOUNT_MISMATCH',
                'error_description' => 'Captured webhook payment amount/currency did not match server order.',
            ]);
            return;
        }

        $this->billing->fulfillCapturedTopUp($tx, $paymentId, $payment);
    }

    protected function handlePaymentFailed(array $payment): void
    {
        $orderId = (string) ($payment['order_id'] ?? '');
        $paymentId = (string) ($payment['id'] ?? '');
        if ($orderId === '') {
            return;
        }

        PaymentTransaction::where('provider_order_id', $orderId)
            ->whereNotIn('status', [PaymentTransaction::STATUS_PAID, PaymentTransaction::STATUS_REFUNDED])
            ->update([
                'provider_payment_id' => $paymentId ?: null,
                'status' => PaymentTransaction::STATUS_FAILED,
                'error_code' => substr((string) ($payment['error_code'] ?? 'PAYMENT_FAILED'), 0, 80),
                'error_description' => substr((string) ($payment['error_description'] ?? 'Payment failed.'), 0, 250),
            ]);
    }

    protected function handleRefund(array $refund, array $payment): void
    {
        $paymentId = (string) ($refund['payment_id'] ?? ($payment['id'] ?? ''));
        if ($paymentId === '') {
            return;
        }

        $refundAmount = (int) ($refund['amount'] ?? ($payment['amount_refunded'] ?? 0));

        DB::transaction(function () use ($paymentId, $refundAmount) {
            $tx = PaymentTransaction::where('provider_payment_id', $paymentId)->lockForUpdate()->first();
            if (!$tx) {
                return;
            }

            $totalRefunded = max($tx->refunded_amount_paise, $refundAmount);
            $isFullRefund = $tx->amount_paise > 0 && $totalRefunded >= $tx->amount_paise;

            $tx->update([
                'refunded_amount_paise' => $totalRefunded,
                'status' => $isFullRefund ? PaymentTransaction::STATUS_REFUNDED : PaymentTransaction::STATUS_PARTIALLY_REFUNDED,
                'refunded_at' => now()->utc(),
            ]);

            // For refunded top-ups, expire remaining unspent credits from that lot (never blindly push balance negative!)
            if ($isFullRefund && $tx->type === PaymentTransaction::TYPE_CREDIT_TOPUP) {
                $lot = CreditLot::where('payment_transaction_id', $tx->id)->lockForUpdate()->first();
                if ($lot && $lot->remaining_credits > 0) {
                    $workspace = Workspace::find($tx->workspace_id);
                    if ($workspace) {
                        $this->ledger->revokeRefundedLot($workspace, $lot, $tx);
                    }
                }
            }
        });
    }

    protected function handleSubscriptionEvent(array $subEntity, array $paymentEntity): void
    {
        $providerSubId = (string) ($subEntity['id'] ?? '');
        if ($providerSubId === '') {
            return;
        }

        $tx = PaymentTransaction::where('provider_subscription_id', $providerSubId)->latest('id')->first();
        $sub = Subscription::where('external_subscription_id', $providerSubId)->latest('id')->first();

        $workspaceId = $tx?->workspace_id ?? $sub?->workspace_id;
        if (!$workspaceId) {
            return; // Unrecognized subscription ID; event logged cleanly
        }

        $workspace = Workspace::find($workspaceId);
        if (!$workspace) {
            return;
        }

        // Prevent out-of-order stale events by fetching authoritative provider state when configured
        $authoritative = $this->razorpay->isConfigured()
            ? $this->razorpay->fetchSubscription($providerSubId)
            : $subEntity;

        $paymentId = !empty($paymentEntity['id']) ? (string) $paymentEntity['id'] : null;
        $this->billing->syncWorkspaceSubscriptionFromProvider($workspace, $tx, $authoritative, $paymentId);
    }

    protected function extractPrimaryEntityId(array $payload): ?string
    {
        foreach (['subscription', 'order', 'payment', 'refund'] as $key) {
            $id = $payload['payload'][$key]['entity']['id'] ?? null;
            if (is_string($id) && $id !== '') {
                return $id;
            }
        }
        return null;
    }

    /**
     * Store only safe metadata fields — NEVER card numbers, emails, phone numbers, or secrets.
     */
    protected function sanitizePayload(array $payload): array
    {
        return [
            'event' => $payload['event'] ?? null,
            'account_id' => $payload['account_id'] ?? null,
            'contains' => $payload['contains'] ?? [],
            'created_at' => $payload['created_at'] ?? null,
            'entities' => [
                'subscription_id' => $payload['payload']['subscription']['entity']['id'] ?? null,
                'subscription_status' => $payload['payload']['subscription']['entity']['status'] ?? null,
                'order_id' => $payload['payload']['order']['entity']['id'] ?? ($payload['payload']['payment']['entity']['order_id'] ?? null),
                'payment_id' => $payload['payload']['payment']['entity']['id'] ?? null,
                'payment_status' => $payload['payload']['payment']['entity']['status'] ?? null,
                'amount' => $payload['payload']['payment']['entity']['amount'] ?? null,
                'currency' => $payload['payload']['payment']['entity']['currency'] ?? null,
                'refund_id' => $payload['payload']['refund']['entity']['id'] ?? null,
            ],
        ];
    }
}
