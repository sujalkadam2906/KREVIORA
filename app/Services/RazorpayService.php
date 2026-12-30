<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class RazorpayService
{
    public function getMode(): string
    {
        return strtolower(trim((string) config('razorpay.mode', 'test')));
    }

    public function isLiveModeBlocked(): bool
    {
        return $this->getMode() !== 'test' && !config('razorpay.allow_live_mode', false);
    }

    public function getKeyId(): ?string
    {
        $val = trim((string) config('razorpay.key_id', ''));
        return $val !== '' ? $val : null;
    }

    protected function getKeySecret(): ?string
    {
        $val = trim((string) config('razorpay.key_secret', ''));
        return $val !== '' ? $val : null;
    }

    protected function getWebhookSecret(): ?string
    {
        $val = trim((string) config('razorpay.webhook_secret', ''));
        return $val !== '' ? $val : null;
    }

    public function hasApiCredentials(): bool
    {
        return $this->getKeyId() !== null && $this->getKeySecret() !== null;
    }

    public function hasWebhookSecret(): bool
    {
        return $this->getWebhookSecret() !== null;
    }

    /**
     * Fail-closed readiness check for Test Mode API calls.
     */
    public function isConfigured(): bool
    {
        if ($this->isLiveModeBlocked()) {
            return false;
        }
        return $this->hasApiCredentials();
    }

    public function getPlanId(string $planCode, string $interval): ?string
    {
        $normalizedInterval = $interval === 'annual' ? 'annual' : 'monthly';
        $planId = trim((string) config("razorpay.plan_ids.{$planCode}.{$normalizedInterval}", ''));
        return $planId !== '' ? $planId : null;
    }

    /**
     * Safe status payload for Inertia UI (NEVER exposes secrets).
     */
    public function getConfigurationStatus(): array
    {
        $keyId = $this->getKeyId();
        $looksLiveKey = $keyId !== null && str_starts_with($keyId, 'rzp_live_');
        $liveBlocked = $this->isLiveModeBlocked() || $looksLiveKey;

        return [
            'mode' => $this->getMode(),
            'live_mode_blocked' => $liveBlocked,
            'api_configured' => $this->isConfigured() && !$looksLiveKey,
            'webhook_configured' => $this->hasWebhookSecret(),
            'key_id_public' => ($this->isConfigured() && !$looksLiveKey) ? $keyId : null,
            'key_mode_mismatch' => $looksLiveKey,
            'currency' => (string) config('razorpay.currency', 'INR'),
            'plans' => [
                'pro' => [
                    'monthly' => $this->getPlanId('pro', 'monthly') !== null,
                    'annual' => $this->getPlanId('pro', 'annual') !== null,
                ],
                'agency' => [
                    'monthly' => $this->getPlanId('agency', 'monthly') !== null,
                    'annual' => $this->getPlanId('agency', 'annual') !== null,
                ],
            ],
            'credit_packs_enabled' => (bool) env('KREVIORA_CREDIT_PACKS_ENABLED', false),
        ];
    }

    protected function client(): PendingRequest
    {
        if ($this->isLiveModeBlocked()) {
            throw new RuntimeException('Razorpay live mode is explicitly disabled in Screen 08. Only Test Mode is permitted.');
        }

        $keyId = $this->getKeyId();
        $keySecret = $this->getKeySecret();
        if (!$keyId || !$keySecret) {
            throw new RuntimeException('Razorpay Test Mode credentials are not configured.');
        }
        if (str_starts_with($keyId, 'rzp_live_')) {
            throw new RuntimeException('A live Razorpay key was detected while live mode is blocked. Refusing request.');
        }

        return Http::baseUrl((string) config('razorpay.api_base_url', 'https://api.razorpay.com/v1'))
            ->withBasicAuth($keyId, $keySecret)
            ->acceptJson()
            ->asJson()
            ->timeout((int) config('razorpay.timeout', 15))
            ->connectTimeout(5)
            ->withOptions(['verify' => GeminiService::resolveTlsVerifyOption()]);
    }

    public function fetchPlan(string $planId): array
    {
        return $this->decodeResponse($this->client()->get("/plans/{$planId}"), 'fetchPlan');
    }

    public function createSubscription(string $providerPlanId, int $totalCount, array $notes = []): array
    {
        $payload = [
            'plan_id' => $providerPlanId,
            'total_count' => max(1, $totalCount),
            'quantity' => 1,
            'customer_notify' => 1,
        ];
        if (!empty($notes)) {
            $payload['notes'] = $notes;
        }

        return $this->decodeResponse($this->client()->post('/subscriptions', $payload), 'createSubscription');
    }

    public function fetchSubscription(string $subscriptionId): array
    {
        return $this->decodeResponse($this->client()->get("/subscriptions/{$subscriptionId}"), 'fetchSubscription');
    }

    public function cancelSubscription(string $subscriptionId, bool $cancelAtCycleEnd = true): array
    {
        return $this->decodeResponse(
            $this->client()->post("/subscriptions/{$subscriptionId}/cancel", [
                'cancel_at_cycle_end' => $cancelAtCycleEnd ? 1 : 0,
            ]),
            'cancelSubscription'
        );
    }

    public function createOrder(int $amountPaise, string $currency, string $receipt, array $notes = []): array
    {
        $payload = [
            'amount' => $amountPaise,
            'currency' => strtoupper($currency),
            'receipt' => substr($receipt, 0, 40),
        ];
        if (!empty($notes)) {
            $payload['notes'] = $notes;
        }

        return $this->decodeResponse($this->client()->post('/orders', $payload), 'createOrder');
    }

    public function fetchOrder(string $orderId): array
    {
        return $this->decodeResponse($this->client()->get("/orders/{$orderId}"), 'fetchOrder');
    }

    public function fetchPayment(string $paymentId): array
    {
        return $this->decodeResponse($this->client()->get("/payments/{$paymentId}"), 'fetchPayment');
    }

    /**
     * Standard Checkout one-time Orders API signature:
     * HMAC-SHA256(order_id + "|" + razorpay_payment_id, key_secret)
     */
    public function verifyOrderPaymentSignature(string $serverOrderId, string $paymentId, string $signature): bool
    {
        $secret = $this->getKeySecret();
        if (!$secret || $serverOrderId === '' || $paymentId === '' || $signature === '') {
            return false;
        }

        $expected = hash_hmac('sha256', "{$serverOrderId}|{$paymentId}", $secret);
        return hash_equals($expected, $signature);
    }

    /**
     * Subscriptions Checkout API signature (verified against razorpay-php Utility.php):
     * HMAC-SHA256(razorpay_payment_id + "|" + razorpay_subscription_id, key_secret)
     */
    public function verifySubscriptionPaymentSignature(string $paymentId, string $serverSubscriptionId, string $signature): bool
    {
        $secret = $this->getKeySecret();
        if (!$secret || $paymentId === '' || $serverSubscriptionId === '' || $signature === '') {
            return false;
        }

        $expected = hash_hmac('sha256', "{$paymentId}|{$serverSubscriptionId}", $secret);
        return hash_equals($expected, $signature);
    }

    /**
     * Webhook signature against the exact raw unparsed HTTP request body.
     */
    public function verifyWebhookSignature(string $rawBody, string $signature): bool
    {
        $secret = $this->getWebhookSecret();
        if (!$secret || $rawBody === '' || $signature === '') {
            return false;
        }

        $expected = hash_hmac('sha256', $rawBody, $secret);
        return hash_equals($expected, $signature);
    }

    protected function decodeResponse(Response $response, string $operation): array
    {
        if ($response->successful()) {
            $data = $response->json();
            return is_array($data) ? $data : [];
        }

        // Log only non-secret diagnostic context
        $errCode = $response->json('error.code');
        $errDesc = $response->json('error.description');
        Log::warning('Razorpay API request failed', [
            'operation' => $operation,
            'status' => $response->status(),
            'error_code' => is_string($errCode) ? $errCode : null,
            'error_description' => is_string($errDesc) ? $errDesc : null,
        ]);

        throw new RuntimeException(
            is_string($errDesc) && $errDesc !== ''
                ? "Payment provider error: {$errDesc}"
                : "Payment provider request failed ({$response->status()})."
        );
    }
}
