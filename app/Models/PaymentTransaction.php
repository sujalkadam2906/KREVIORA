<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaymentTransaction extends Model
{
    public const TYPE_SUBSCRIPTION = 'subscription';
    public const TYPE_CREDIT_TOPUP = 'credit_topup';

    public const STATUS_PENDING = 'pending';
    public const STATUS_CHECKOUT_CREATED = 'checkout_created';
    public const STATUS_VERIFICATION_PENDING = 'verification_pending';
    public const STATUS_AUTHORIZED = 'authorized';
    public const STATUS_CAPTURED = 'captured';
    public const STATUS_PAID = 'paid';
    public const STATUS_FAILED = 'failed';
    public const STATUS_REFUNDED = 'refunded';
    public const STATUS_PARTIALLY_REFUNDED = 'partially_refunded';
    public const STATUS_DISPUTED = 'disputed';
    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'workspace_id',
        'user_id',
        'subscription_id',
        'plan_id',
        'credit_pack_id',
        'type',
        'provider',
        'provider_mode',
        'provider_order_id',
        'provider_subscription_id',
        'provider_payment_id',
        'provider_invoice_id',
        'provider_plan_id',
        'billing_interval',
        'idempotency_key',
        'subtotal_paise',
        'tax_paise',
        'amount_paise',
        'currency',
        'status',
        'refunded_amount_paise',
        'receipt_url',
        'item_snapshot',
        'error_code',
        'error_description',
        'verified_at',
        'paid_at',
        'refunded_at',
    ];

    protected $casts = [
        'subtotal_paise' => 'integer',
        'tax_paise' => 'integer',
        'amount_paise' => 'integer',
        'refunded_amount_paise' => 'integer',
        'item_snapshot' => 'array',
        'verified_at' => 'datetime',
        'paid_at' => 'datetime',
        'refunded_at' => 'datetime',
    ];

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    public function creditPack(): BelongsTo
    {
        return $this->belongsTo(CreditPack::class);
    }

    public function maskedProviderReference(): ?string
    {
        $raw = $this->provider_payment_id ?: $this->provider_order_id ?: $this->provider_subscription_id;
        if (!$raw) {
            return null;
        }
        $len = strlen($raw);
        if ($len <= 10) {
            return $raw;
        }
        return substr($raw, 0, 6) . '…' . substr($raw, -4);
    }
}
