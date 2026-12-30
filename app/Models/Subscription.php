<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Subscription extends Model
{
    use HasFactory;

    public const STATUS_PENDING_CHECKOUT = 'pending_checkout';
    public const STATUS_AUTH_PENDING = 'authentication_pending';
    public const STATUS_ACTIVE = 'active';
    public const STATUS_PENDING = 'pending';
    public const STATUS_RENEWAL_PENDING = 'renewal_pending';
    public const STATUS_PAST_DUE = 'past_due';
    public const STATUS_GRACE_PERIOD = 'grace_period';
    public const STATUS_HALTED = 'halted';
    public const STATUS_PAUSED = 'paused';
    public const STATUS_CANCELLED = 'cancelled';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_EXPIRED = 'expired';

    protected $fillable = [
        'workspace_id',
        'plan_id',
        'pending_plan_id',
        'pending_billing_interval',
        'status',
        'provider',
        'provider_plan_id',
        'provider_status',
        'billing_interval',
        'starts_at',
        'ends_at',
        'current_period_start',
        'current_period_end',
        'billing_anchor_day',
        'cancel_at_period_end',
        'cancelled_at',
        'grace_period_ends_at',
        'external_provider',
        'external_subscription_id',
        'plan_snapshot',
        'last_synced_at',
        'metadata',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'current_period_start' => 'datetime',
        'current_period_end' => 'datetime',
        'billing_anchor_day' => 'integer',
        'cancel_at_period_end' => 'boolean',
        'cancelled_at' => 'datetime',
        'grace_period_ends_at' => 'datetime',
        'plan_snapshot' => 'array',
        'last_synced_at' => 'datetime',
        'metadata' => 'array',
    ];

    public function pendingPlan(): BelongsTo
    {
        return $this->belongsTo(Plan::class, 'pending_plan_id');
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(SubscriptionEvent::class)->latest('id');
    }
}
