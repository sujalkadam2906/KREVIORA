<?php

namespace App\Services;

use App\Exceptions\InsufficientCreditsException;
use App\Models\BusinessProject;
use App\Models\CreditAccount;
use App\Models\CreditLot;
use App\Models\CreditReservation;
use App\Models\CreditTransaction;
use App\Models\PaymentTransaction;
use App\Models\Subscription;
use App\Models\UsageRecord;
use App\Models\User;
use App\Models\Workspace;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class CreditLedgerService
{
    public function getOperationCost(string $operationType): int
    {
        $costs = config('credits.operation_costs', []);
        if (!array_key_exists($operationType, $costs)) {
            throw new InvalidArgumentException("Unknown metered operation type [{$operationType}].");
        }

        return max(0, (int) $costs[$operationType]);
    }

    public function ensureAccount(Workspace $workspace): CreditAccount
    {
        return CreditAccount::firstOrCreate(
            ['workspace_id' => $workspace->id],
            ['available_credits' => 0, 'purchased_credits' => 0, 'reserved_credits' => 0]
        );
    }

    /**
     * Expire any overdue purchased top-up credit lots lazily and idempotently.
     */
    public function expireOverdueLots(Workspace $workspace): int
    {
        return DB::transaction(function () use ($workspace) {
            $account = CreditAccount::where('workspace_id', $workspace->id)->lockForUpdate()->first();
            if (!$account) {
                return 0;
            }

            $overdueLots = CreditLot::where('workspace_id', $workspace->id)
                ->where('status', CreditLot::STATUS_ACTIVE)
                ->where('expires_at', '<=', now()->utc())
                ->lockForUpdate()
                ->get();

            $expiredTotal = 0;
            foreach ($overdueLots as $lot) {
                $qty = max(0, (int) $lot->remaining_credits);
                $lot->update([
                    'remaining_credits' => 0,
                    'status' => CreditLot::STATUS_EXPIRED,
                ]);

                if ($qty > 0) {
                    $expiredTotal += $qty;
                    $account->purchased_credits = max(0, $account->purchased_credits - $qty);
                    $account->save();

                    $key = "lot_expire:{$lot->id}";
                    if (!CreditTransaction::where('idempotency_key', $key)->exists()) {
                        CreditTransaction::create([
                            'credit_account_id' => $account->id,
                            'workspace_id' => $workspace->id,
                            'actor_user_id' => null,
                            'type' => 'expire',
                            'amount' => -$qty,
                            'balance_after' => $account->totalAvailableCredits(),
                            'reserved_after' => $account->reserved_credits,
                            'idempotency_key' => $key,
                            'reference_type' => 'topup_expiry',
                            'reference_id' => (string) $lot->id,
                            'status' => 'completed',
                            'description' => "Purchased credit pack expired ({$lot->pack_code})",
                            'metadata' => ['lot_id' => $lot->id, 'bucket' => 'purchased'],
                            'created_at' => now()->utc(),
                        ]);
                    }
                }
            }

            return $expiredTotal;
        });
    }

    /**
     * Grant included credits idempotently inside a locked transaction.
     */
    public function grant(
        Workspace $workspace,
        int $amount,
        string $idempotencyKey,
        string $referenceType,
        ?string $referenceId,
        string $description,
        ?User $actor = null,
        array $metadata = []
    ): CreditTransaction {
        if ($amount < 0) {
            throw new InvalidArgumentException('Grant amount cannot be negative.');
        }

        return DB::transaction(function () use ($workspace, $amount, $idempotencyKey, $referenceType, $referenceId, $description, $actor, $metadata) {
            $existing = CreditTransaction::where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing;
            }

            $account = $this->lockOrCreateAccount($workspace);
            $account->available_credits += $amount;
            $account->save();

            return CreditTransaction::create([
                'credit_account_id' => $account->id,
                'workspace_id' => $workspace->id,
                'actor_user_id' => $actor?->id,
                'type' => 'grant',
                'amount' => $amount,
                'balance_after' => $account->totalAvailableCredits(),
                'reserved_after' => $account->reserved_credits,
                'idempotency_key' => $idempotencyKey,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'status' => 'completed',
                'description' => $description,
                'metadata' => $this->sanitizeMetadata(array_merge(['bucket' => 'included'], $metadata)),
                'created_at' => now()->utc(),
            ]);
        });
    }

    /**
     * Grant a purchased top-up credit lot separately from monthly included credits.
     */
    public function grantPurchasedLot(
        Workspace $workspace,
        PaymentTransaction $paymentTx,
        int $credits,
        string $packCode,
        CarbonImmutable $expiresAt,
        string $description,
        ?User $actor = null,
        array $metadata = []
    ): CreditLot {
        $grantKey = "topup_grant:tx:{$paymentTx->id}";

        return DB::transaction(function () use ($workspace, $paymentTx, $credits, $packCode, $expiresAt, $description, $actor, $metadata, $grantKey) {
            $existingLot = CreditLot::where('payment_transaction_id', $paymentTx->id)->first();
            if ($existingLot) {
                return $existingLot;
            }

            $account = $this->lockOrCreateAccount($workspace);
            $account->purchased_credits += $credits;
            $account->save();

            $lot = CreditLot::create([
                'credit_account_id' => $account->id,
                'workspace_id' => $workspace->id,
                'payment_transaction_id' => $paymentTx->id,
                'pack_code' => $packCode,
                'initial_credits' => $credits,
                'remaining_credits' => $credits,
                'status' => CreditLot::STATUS_ACTIVE,
                'expires_at' => $expiresAt,
            ]);

            if (!CreditTransaction::where('idempotency_key', $grantKey)->exists()) {
                CreditTransaction::create([
                    'credit_account_id' => $account->id,
                    'workspace_id' => $workspace->id,
                    'actor_user_id' => $actor?->id,
                    'type' => 'grant',
                    'amount' => $credits,
                    'balance_after' => $account->totalAvailableCredits(),
                    'reserved_after' => $account->reserved_credits,
                    'idempotency_key' => $grantKey,
                    'reference_type' => 'credit_topup',
                    'reference_id' => (string) $paymentTx->id,
                    'status' => 'completed',
                    'description' => $description,
                    'metadata' => $this->sanitizeMetadata(array_merge([
                        'bucket' => 'purchased',
                        'lot_id' => $lot->id,
                        'pack_code' => $packCode,
                        'expires_at' => $expiresAt->toIso8601String(),
                    ], $metadata)),
                    'created_at' => now()->utc(),
                ]);
            }

            return $lot;
        });
    }

    /**
     * Revoke remaining unspent credits from a refunded top-up lot without
     * silently driving the workspace balance negative.
     */
    public function revokeRefundedLot(Workspace $workspace, CreditLot $lot, PaymentTransaction $paymentTx): int
    {
        $revokeKey = "lot_refund:{$lot->id}:tx:{$paymentTx->id}";

        return DB::transaction(function () use ($workspace, $lot, $paymentTx, $revokeKey) {
            if (CreditTransaction::where('idempotency_key', $revokeKey)->exists()) {
                return 0;
            }

            $account = $this->lockOrCreateAccount($workspace);
            $lockedLot = CreditLot::where('id', $lot->id)->lockForUpdate()->firstOrFail();
            $remaining = max(0, (int) $lockedLot->remaining_credits);

            $lockedLot->update([
                'remaining_credits' => 0,
                'status' => CreditLot::STATUS_REFUNDED,
            ]);

            if ($remaining > 0) {
                $account->purchased_credits = max(0, $account->purchased_credits - $remaining);
                $account->save();
            }

            CreditTransaction::create([
                'credit_account_id' => $account->id,
                'workspace_id' => $workspace->id,
                'actor_user_id' => null,
                'type' => 'expire',
                'amount' => -$remaining,
                'balance_after' => $account->totalAvailableCredits(),
                'reserved_after' => $account->reserved_credits,
                'idempotency_key' => $revokeKey,
                'reference_type' => 'topup_refund',
                'reference_id' => (string) $paymentTx->id,
                'status' => 'completed',
                'description' => "Revoked {$remaining} unspent credits following refunded top-up",
                'metadata' => [
                    'bucket' => 'purchased',
                    'lot_id' => $lockedLot->id,
                    'unrecoverable_spent_credits' => max(0, $lockedLot->initial_credits - $remaining),
                ],
                'created_at' => now()->utc(),
            ]);

            return $remaining;
        });
    }

    /**
     * Lazy, idempotent monthly renewal settlement:
     * - Expires leftover included monthly credits (available_credits) when rollover is disabled.
     * - NEVER expires purchased top-up credit lots (those carry their own 12-month expiry).
     */
    public function applyMonthlyRenewal(
        Workspace $workspace,
        Subscription $subscription,
        CarbonImmutable $periodStart,
        int $allocation,
        bool $rolloverEnabled
    ): void {
        $periodKey = $periodStart->utc()->format('Y-m-d\TH:i:s\Z');
        $grantKey = "renewal_grant:{$subscription->id}:{$periodKey}";
        $expireKey = "renewal_expire:{$subscription->id}:{$periodKey}";

        DB::transaction(function () use ($workspace, $subscription, $periodStart, $allocation, $rolloverEnabled, $grantKey, $expireKey) {
            if (CreditTransaction::where('idempotency_key', $grantKey)->exists()) {
                return;
            }

            $account = $this->lockOrCreateAccount($workspace);

            if (CreditTransaction::where('idempotency_key', $grantKey)->exists()) {
                return;
            }

            if (!$rolloverEnabled && $account->available_credits > 0 && !CreditTransaction::where('idempotency_key', $expireKey)->exists()) {
                $expiredAmount = $account->available_credits;
                $account->available_credits = 0;
                $account->save();

                CreditTransaction::create([
                    'credit_account_id' => $account->id,
                    'workspace_id' => $workspace->id,
                    'actor_user_id' => null,
                    'type' => 'expire',
                    'amount' => -$expiredAmount,
                    'balance_after' => $account->totalAvailableCredits(),
                    'reserved_after' => $account->reserved_credits,
                    'idempotency_key' => $expireKey,
                    'reference_type' => 'monthly_expiry',
                    'reference_id' => (string) $subscription->id,
                    'status' => 'completed',
                    'description' => 'Unused monthly included credits expired (no rollover policy)',
                    'metadata' => ['period_start' => $periodStart->toIso8601String(), 'bucket' => 'included'],
                    'created_at' => now()->utc(),
                ]);
            }

            $grantAmount = max(0, $allocation);
            $account->available_credits += $grantAmount;
            $account->last_renewed_period_start = $periodStart;
            $account->save();

            CreditTransaction::create([
                'credit_account_id' => $account->id,
                'workspace_id' => $workspace->id,
                'actor_user_id' => null,
                'type' => 'grant',
                'amount' => $grantAmount,
                'balance_after' => $account->totalAvailableCredits(),
                'reserved_after' => $account->reserved_credits,
                'idempotency_key' => $grantKey,
                'reference_type' => 'monthly_renewal',
                'reference_id' => (string) $subscription->id,
                'status' => 'completed',
                'description' => 'Monthly subscription included credit allocation',
                'metadata' => [
                    'plan_id' => $subscription->plan_id,
                    'period_start' => $periodStart->toIso8601String(),
                    'bucket' => 'included',
                ],
                'created_at' => now()->utc(),
            ]);
        });
    }

    /**
     * Reserve credits atomically before a metered AI operation.
     * Consumption order: included monthly credits FIRST, then oldest non-expired purchased lots.
     *
     * @throws InsufficientCreditsException
     */
    public function reserve(
        Workspace $workspace,
        string $operationType,
        string $idempotencyKey,
        ?User $actor = null,
        ?BusinessProject $project = null,
        ?int $overrideCost = null,
        array $metadata = []
    ): CreditReservation {
        app(SubscriptionService::class)->syncPeriodAndLazyRenewal($workspace);
        $this->expireOverdueLots($workspace);

        $cost = $overrideCost !== null ? max(0, $overrideCost) : $this->getOperationCost($operationType);

        return DB::transaction(function () use ($workspace, $operationType, $idempotencyKey, $actor, $project, $cost, $metadata) {
            $existingReservation = CreditReservation::where('idempotency_key', $idempotencyKey)->first();
            if ($existingReservation) {
                return $existingReservation;
            }

            $account = $this->lockOrCreateAccount($workspace);
            $totalAvailable = $account->totalAvailableCredits();

            if ($totalAvailable < $cost) {
                throw new InsufficientCreditsException($cost, $totalAvailable);
            }

            // 1. Consume included monthly credits first
            $includedUsed = min($account->available_credits, $cost);
            $remainingNeeded = $cost - $includedUsed;
            $account->available_credits -= $includedUsed;

            // 2. Consume oldest non-expired purchased top-up lots next
            $purchasedUsed = 0;
            $lotAllocations = [];
            if ($remainingNeeded > 0) {
                $activeLots = CreditLot::where('workspace_id', $workspace->id)
                    ->where('status', CreditLot::STATUS_ACTIVE)
                    ->where('remaining_credits', '>', 0)
                    ->where('expires_at', '>', now()->utc())
                    ->orderBy('expires_at')
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get();

                foreach ($activeLots as $lot) {
                    if ($remainingNeeded <= 0) {
                        break;
                    }
                    $take = min($lot->remaining_credits, $remainingNeeded);
                    $lot->remaining_credits -= $take;
                    if ($lot->remaining_credits <= 0) {
                        $lot->status = CreditLot::STATUS_EXHAUSTED;
                    }
                    $lot->save();

                    $lotAllocations[] = ['lot_id' => $lot->id, 'amount' => $take];
                    $purchasedUsed += $take;
                    $remainingNeeded -= $take;
                }

                if ($remainingNeeded > 0) {
                    throw new InsufficientCreditsException($cost, $totalAvailable);
                }

                $account->purchased_credits = max(0, $account->purchased_credits - $purchasedUsed);
            }

            $account->reserved_credits += $cost;
            $account->save();

            $reserveMeta = $this->sanitizeMetadata(array_merge($metadata, [
                'included_used' => $includedUsed,
                'purchased_used' => $purchasedUsed,
            ]));

            $reserveTx = CreditTransaction::create([
                'credit_account_id' => $account->id,
                'workspace_id' => $workspace->id,
                'actor_user_id' => $actor?->id,
                'type' => 'reserve',
                'amount' => -$cost,
                'balance_after' => $account->totalAvailableCredits(),
                'reserved_after' => $account->reserved_credits,
                'idempotency_key' => "reserve:{$idempotencyKey}",
                'reference_type' => $operationType,
                'reference_id' => $project ? (string) $project->id : null,
                'status' => 'pending',
                'description' => 'Credits reserved for ' . str_replace('_', ' ', $operationType),
                'metadata' => $reserveMeta,
                'created_at' => now()->utc(),
            ]);

            $ttl = max(1, (int) config('credits.reservation_ttl_minutes', 15));

            $reservation = CreditReservation::create([
                'credit_account_id' => $account->id,
                'workspace_id' => $workspace->id,
                'actor_user_id' => $actor?->id,
                'business_project_id' => $project?->id,
                'operation_type' => $operationType,
                'credits_reserved' => $cost,
                'included_reserved' => $includedUsed,
                'purchased_reserved' => $purchasedUsed,
                'lot_allocations' => $lotAllocations,
                'status' => 'reserved',
                'idempotency_key' => $idempotencyKey,
                'reserve_transaction_id' => $reserveTx->id,
                'metadata' => $reserveMeta,
                'expires_at' => now()->utc()->addMinutes($ttl),
            ]);

            UsageRecord::create([
                'workspace_id' => $workspace->id,
                'user_id' => $actor?->id,
                'business_project_id' => $project?->id,
                'credit_reservation_id' => $reservation->id,
                'credit_transaction_id' => $reserveTx->id,
                'operation_type' => $operationType,
                'units' => 1,
                'credits_charged' => $cost,
                'status' => 'reserved',
                'idempotency_key' => "usage:{$idempotencyKey}",
                'metadata' => $reserveMeta,
            ]);

            return $reservation;
        });
    }

    /**
     * Settle a reservation after the AI operation succeeds.
     */
    public function settle(CreditReservation $reservation, array $telemetry = []): CreditReservation
    {
        return DB::transaction(function () use ($reservation, $telemetry) {
            $lockedRes = CreditReservation::where('id', $reservation->id)->lockForUpdate()->firstOrFail();
            if ($lockedRes->status !== 'reserved') {
                return $lockedRes;
            }

            $account = CreditAccount::where('id', $lockedRes->credit_account_id)->lockForUpdate()->firstOrFail();
            $cost = $lockedRes->credits_reserved;

            $account->reserved_credits = max(0, $account->reserved_credits - $cost);
            $account->save();

            $settleKey = "settle:{$lockedRes->idempotency_key}";
            $settleTx = CreditTransaction::where('idempotency_key', $settleKey)->first();

            if (!$settleTx) {
                $settleTx = CreditTransaction::create([
                    'credit_account_id' => $account->id,
                    'workspace_id' => $lockedRes->workspace_id,
                    'actor_user_id' => $lockedRes->actor_user_id,
                    'type' => 'settle',
                    'amount' => 0,
                    'balance_after' => $account->totalAvailableCredits(),
                    'reserved_after' => $account->reserved_credits,
                    'idempotency_key' => $settleKey,
                    'reference_type' => $lockedRes->operation_type,
                    'reference_id' => $lockedRes->business_project_id ? (string) $lockedRes->business_project_id : null,
                    'status' => 'completed',
                    'description' => 'Settled ' . $cost . ' credits for ' . str_replace('_', ' ', $lockedRes->operation_type),
                    'metadata' => $this->sanitizeMetadata(array_merge([
                        'credits_settled' => $cost,
                        'included_used' => $lockedRes->included_reserved,
                        'purchased_used' => $lockedRes->purchased_reserved,
                    ], $telemetry)),
                    'created_at' => now()->utc(),
                ]);
            }

            if ($lockedRes->reserve_transaction_id) {
                CreditTransaction::where('id', $lockedRes->reserve_transaction_id)->update(['status' => 'completed']);
            }

            $lockedRes->update([
                'status' => 'settled',
                'settlement_transaction_id' => $settleTx->id,
                'settled_at' => now()->utc(),
                'metadata' => $this->sanitizeMetadata(array_merge($lockedRes->metadata ?? [], $telemetry)),
            ]);

            UsageRecord::where('credit_reservation_id', $lockedRes->id)->update([
                'status' => 'succeeded',
                'credits_charged' => $cost,
                'credit_transaction_id' => $settleTx->id,
                'metadata' => $this->sanitizeMetadata(array_merge($lockedRes->metadata ?? [], $telemetry)),
            ]);

            return $lockedRes->fresh();
        });
    }

    /**
     * Release / refund reserved credits back into their exact original buckets.
     */
    public function release(CreditReservation $reservation, string $reason = 'operation_failed'): CreditReservation
    {
        return DB::transaction(function () use ($reservation, $reason) {
            $lockedRes = CreditReservation::where('id', $reservation->id)->lockForUpdate()->firstOrFail();
            if ($lockedRes->status !== 'reserved') {
                return $lockedRes;
            }

            $account = CreditAccount::where('id', $lockedRes->credit_account_id)->lockForUpdate()->firstOrFail();
            $cost = $lockedRes->credits_reserved;

            $includedRestore = (int) ($lockedRes->included_reserved ?: ($cost - (int) $lockedRes->purchased_reserved));
            $purchasedRestore = 0;

            $account->reserved_credits = max(0, $account->reserved_credits - $cost);
            $account->available_credits += max(0, $includedRestore);

            // Restore exact top-up lot allocations if still valid
            foreach ((array) ($lockedRes->lot_allocations ?? []) as $alloc) {
                $lotId = (int) ($alloc['lot_id'] ?? 0);
                $qty = (int) ($alloc['amount'] ?? 0);
                if ($lotId > 0 && $qty > 0) {
                    $lot = CreditLot::where('id', $lotId)->lockForUpdate()->first();
                    if ($lot && in_array($lot->status, [CreditLot::STATUS_ACTIVE, CreditLot::STATUS_EXHAUSTED], true) && $lot->expires_at->gt(now()->utc())) {
                        $lot->remaining_credits += $qty;
                        $lot->status = CreditLot::STATUS_ACTIVE;
                        $lot->save();
                        $purchasedRestore += $qty;
                    }
                }
            }
            $account->purchased_credits += $purchasedRestore;
            $account->save();

            $releaseKey = "release:{$lockedRes->idempotency_key}";
            $releaseTx = CreditTransaction::where('idempotency_key', $releaseKey)->first();

            if (!$releaseTx) {
                $releaseTx = CreditTransaction::create([
                    'credit_account_id' => $account->id,
                    'workspace_id' => $lockedRes->workspace_id,
                    'actor_user_id' => $lockedRes->actor_user_id,
                    'type' => 'release',
                    'amount' => $cost,
                    'balance_after' => $account->totalAvailableCredits(),
                    'reserved_after' => $account->reserved_credits,
                    'idempotency_key' => $releaseKey,
                    'reference_type' => $lockedRes->operation_type,
                    'reference_id' => $lockedRes->business_project_id ? (string) $lockedRes->business_project_id : null,
                    'status' => 'released',
                    'description' => 'Refunded ' . $cost . ' reserved credits (' . str_replace('_', ' ', $reason) . ')',
                    'metadata' => $this->sanitizeMetadata([
                        'reason' => $reason,
                        'included_restored' => $includedRestore,
                        'purchased_restored' => $purchasedRestore,
                    ]),
                    'created_at' => now()->utc(),
                ]);
            }

            if ($lockedRes->reserve_transaction_id) {
                CreditTransaction::where('id', $lockedRes->reserve_transaction_id)->update(['status' => 'released']);
            }

            $lockedRes->update([
                'status' => 'released',
                'settlement_transaction_id' => $releaseTx->id,
                'released_at' => now()->utc(),
            ]);

            UsageRecord::where('credit_reservation_id', $lockedRes->id)->update([
                'status' => 'failed',
                'credits_charged' => 0,
                'credit_transaction_id' => $releaseTx->id,
                'metadata' => $this->sanitizeMetadata(['reason' => $reason]),
            ]);

            return $lockedRes->fresh();
        });
    }

    public function reconcileStaleReservations(Workspace $workspace): int
    {
        $stale = CreditReservation::where('workspace_id', $workspace->id)
            ->where('status', 'reserved')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now()->utc())
            ->get();

        $releasedCount = 0;
        foreach ($stale as $res) {
            $updated = $this->release($res, 'reservation_expired');
            if ($updated->status === 'released') {
                $releasedCount++;
            }
        }

        return $releasedCount;
    }

    protected function lockOrCreateAccount(Workspace $workspace): CreditAccount
    {
        $account = CreditAccount::where('workspace_id', $workspace->id)->lockForUpdate()->first();
        if (!$account) {
            $account = CreditAccount::create([
                'workspace_id' => $workspace->id,
                'available_credits' => 0,
                'purchased_credits' => 0,
                'reserved_credits' => 0,
            ]);
            $account = CreditAccount::where('id', $account->id)->lockForUpdate()->firstOrFail();
        }
        return $account;
    }

    protected function sanitizeMetadata(array $metadata): array
    {
        $blockedKeys = ['prompt', 'system_prompt', 'user_prompt', 'api_key', 'password', 'token', 'secret', 'extracted_text'];
        $clean = [];

        foreach ($metadata as $key => $value) {
            if (in_array(strtolower((string) $key), $blockedKeys, true)) {
                continue;
            }
            if (is_scalar($value) || is_null($value)) {
                $clean[$key] = $value;
            } elseif (is_array($value)) {
                $clean[$key] = array_slice($value, 0, 20);
            }
        }

        return $clean;
    }
}
