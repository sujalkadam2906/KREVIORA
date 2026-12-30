<?php

namespace App\Services;

use App\Models\CreditPack;
use App\Models\Plan;
use Illuminate\Support\Collection;

class PlanCatalogService
{
    /**
     * Ensure configured default plans exist in the database without
     * overwriting intentionally customized commercial plan records.
     */
    public function ensureSeeded(): void
    {
        foreach (config('credits.plans', []) as $planDef) {
            Plan::firstOrCreate(
                ['code' => $planDef['code']],
                [
                    'name' => $planDef['name'],
                    'description' => $planDef['description'],
                    'billing_interval' => $planDef['billing_interval'],
                    'price_paise' => $planDef['price_paise'],
                    'annual_price_paise' => $planDef['annual_price_paise'] ?? null,
                    'currency' => $planDef['currency'],
                    'monthly_credits' => $planDef['monthly_credits'],
                    'project_limit' => $planDef['project_limit'],
                    'published_site_limit' => $planDef['published_site_limit'] ?? null,
                    'custom_domain_limit' => $planDef['custom_domain_limit'] ?? null,
                    'seat_limit' => $planDef['seat_limit'] ?? null,
                    'rollover_enabled' => $planDef['rollover_enabled'],
                    'is_topup_eligible' => $planDef['is_topup_eligible'] ?? false,
                    'tax_inclusive' => $planDef['tax_inclusive'] ?? false,
                    'entitlements' => $planDef['entitlements'],
                    'is_active' => $planDef['is_active'],
                    'is_purchasable' => $planDef['is_purchasable'],
                    'is_commercial_finalized' => $planDef['is_commercial_finalized'],
                    'sort_order' => $planDef['sort_order'],
                ]
            );
        }

        foreach (config('credits.credit_packs', []) as $packDef) {
            CreditPack::firstOrCreate(
                ['code' => $packDef['code']],
                [
                    'name' => $packDef['name'],
                    'description' => $packDef['description'],
                    'credits' => $packDef['credits'],
                    'price_paise' => $packDef['price_paise'],
                    'currency' => $packDef['currency'],
                    'expiry_months' => $packDef['expiry_months'],
                    'is_active' => $packDef['is_active'],
                    'is_test_only' => $packDef['is_test_only'],
                    'is_purchasable' => $packDef['is_purchasable'],
                    'sort_order' => $packDef['sort_order'],
                ]
            );
        }
    }

    public function getFreePlan(): Plan
    {
        $this->ensureSeeded();

        return Plan::where('code', 'free')->firstOrFail();
    }

    public function getActiveCatalog(): Collection
    {
        $this->ensureSeeded();

        return Plan::where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();
    }

    public function findByCode(string $code): ?Plan
    {
        $this->ensureSeeded();

        return Plan::where('code', $code)->first();
    }

    public function getActiveCreditPacks(): Collection
    {
        $this->ensureSeeded();

        return CreditPack::where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();
    }

    public function findPackByCode(string $code): ?CreditPack
    {
        $this->ensureSeeded();

        return CreditPack::where('code', $code)->first();
    }
}
