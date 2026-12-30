<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Plan extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'description',
        'billing_interval',
        'price_paise',
        'annual_price_paise',
        'currency',
        'monthly_credits',
        'project_limit',
        'published_site_limit',
        'custom_domain_limit',
        'seat_limit',
        'rollover_enabled',
        'is_topup_eligible',
        'tax_inclusive',
        'entitlements',
        'is_active',
        'is_purchasable',
        'is_commercial_finalized',
        'sort_order',
    ];

    protected $casts = [
        'price_paise' => 'integer',
        'annual_price_paise' => 'integer',
        'monthly_credits' => 'integer',
        'project_limit' => 'integer',
        'published_site_limit' => 'integer',
        'custom_domain_limit' => 'integer',
        'seat_limit' => 'integer',
        'rollover_enabled' => 'boolean',
        'is_topup_eligible' => 'boolean',
        'tax_inclusive' => 'boolean',
        'entitlements' => 'array',
        'is_active' => 'boolean',
        'is_purchasable' => 'boolean',
        'is_commercial_finalized' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    public function entitlement(string $key, mixed $default = null): mixed
    {
        return $this->entitlements[$key] ?? $default;
    }
}
