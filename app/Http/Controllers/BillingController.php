<?php

namespace App\Http\Controllers;

use App\Exceptions\EntitlementDeniedException;
use App\Models\CreditLot;
use App\Models\CreditPack;
use App\Models\CreditTransaction;
use App\Models\CustomDomain;
use App\Models\PaymentTransaction;
use App\Models\Plan;
use App\Models\UsageRecord;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Services\BillingService;
use App\Services\CreditLedgerService;
use App\Services\EntitlementService;
use App\Services\PlanCatalogService;
use App\Services\RazorpayService;
use App\Services\SubscriptionService;
use App\Services\WorkspaceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;
use RuntimeException;

class BillingController extends Controller
{
    public function index(
        Request $request,
        WorkspaceService $workspaces,
        PlanCatalogService $catalog,
        SubscriptionService $subscriptions,
        CreditLedgerService $ledger,
        EntitlementService $entitlements,
        RazorpayService $razorpay,
        BillingService $billing
    ): Response {
        $user = $request->user();
        $workspace = $workspaces->resolveCurrentWorkspace($user);
        $ledger->reconcileStaleReservations($workspace);
        $ledger->expireOverdueLots($workspace);
        $sub = $subscriptions->syncPeriodAndLazyRenewal($workspace);
        $sub->loadMissing(['plan', 'pendingPlan']);

        $account = $ledger->ensureAccount($workspace);
        $state = $entitlements->resolveEffectiveState($workspace);
        $userRole = $workspaces->getRole($user, $workspace) ?? WorkspaceMember::ROLE_VIEWER;

        $projectsCheck = $entitlements->check($workspace, 'create_project');
        $publishedCheck = $entitlements->check($workspace, 'publish_site');
        $domainsCheck = $entitlements->check($workspace, 'add_custom_domain');
        $membersCheck = $entitlements->check($workspace, 'add_workspace_member');

        $members = $workspace->members()
            ->with('user:id,name,email')
            ->orderBy('id')
            ->get()
            ->map(fn (WorkspaceMember $m) => [
                'id' => $m->id,
                'user_id' => $m->user_id,
                'name' => $m->user?->name ?? 'Member',
                'email' => $m->user?->email ?? '',
                'role' => $m->role,
                'joined_at' => $m->joined_at?->toDateString(),
                'is_self' => $m->user_id === $user->id,
            ])
            ->values();

        $userWorkspaces = $user->workspaces()
            ->orderBy('workspaces.id')
            ->get()
            ->map(fn (Workspace $ws) => [
                'id' => $ws->id,
                'name' => $ws->name,
                'slug' => $ws->slug,
                'type' => $ws->type,
                'role' => $ws->pivot->role ?? WorkspaceMember::ROLE_VIEWER,
                'is_current' => $ws->id === $workspace->id,
            ])
            ->values();

        $plans = $catalog->getActiveCatalog()
            ->map(function (Plan $p) use ($sub, $razorpay, $billing) {
                $monthlyTax = $p->price_paise !== null ? $billing->calculateTaxBreakdown($p->price_paise) : null;
                $annualTax = $p->annual_price_paise !== null ? $billing->calculateTaxBreakdown($p->annual_price_paise) : null;

                return [
                    'id' => $p->id,
                    'code' => $p->code,
                    'name' => $p->name,
                    'description' => $p->description,
                    'billing_interval' => $p->billing_interval,
                    'price_paise' => $p->price_paise,
                    'annual_price_paise' => $p->annual_price_paise,
                    'monthly_tax' => $monthlyTax,
                    'annual_tax' => $annualTax,
                    'currency' => $p->currency,
                    'monthly_credits' => $p->monthly_credits,
                    'project_limit' => $p->project_limit,
                    'published_site_limit' => $p->published_site_limit,
                    'custom_domain_limit' => $p->custom_domain_limit,
                    'seat_limit' => $p->seat_limit,
                    'rollover_enabled' => (bool) $p->rollover_enabled,
                    'is_topup_eligible' => (bool) $p->is_topup_eligible,
                    'entitlements' => $p->entitlements ?? [],
                    'is_purchasable' => (bool) $p->is_purchasable,
                    'is_commercial_finalized' => (bool) $p->is_commercial_finalized,
                    'is_current' => $sub->plan_id === $p->id,
                    'is_pending_downgrade' => $sub->pending_plan_id === $p->id,
                    'provider_plan_configured' => [
                        'monthly' => $p->code === 'free' || $razorpay->getPlanId($p->code, 'monthly') !== null,
                        'annual' => $p->code === 'free' || $razorpay->getPlanId($p->code, 'annual') !== null,
                    ],
                ];
            })
            ->values();

        $creditPacks = $catalog->getActiveCreditPacks()
            ->map(fn (CreditPack $pack) => [
                'id' => $pack->id,
                'code' => $pack->code,
                'name' => $pack->name,
                'description' => $pack->description,
                'credits' => $pack->credits,
                'price_paise' => $pack->price_paise,
                'tax' => $pack->price_paise !== null ? $billing->calculateTaxBreakdown($pack->price_paise) : null,
                'currency' => $pack->currency,
                'expiry_months' => $pack->expiry_months,
                'is_test_only' => (bool) $pack->is_test_only,
                'is_purchasable' => (bool) $pack->is_purchasable,
            ])
            ->values();

        $transactions = CreditTransaction::where('workspace_id', $workspace->id)
            ->with('actor:id,name')
            ->latest('id')
            ->take(20)
            ->get()
            ->map(fn (CreditTransaction $tx) => $this->serializeTransaction($tx))
            ->values();

        $usageRecords = UsageRecord::where('workspace_id', $workspace->id)
            ->with(['user:id,name', 'project:id,name'])
            ->latest('id')
            ->take(20)
            ->get()
            ->map(fn (UsageRecord $u) => $this->serializeUsage($u))
            ->values();

        $payments = PaymentTransaction::where('workspace_id', $workspace->id)
            ->latest('id')
            ->take(20)
            ->get()
            ->map(fn (PaymentTransaction $p) => $this->serializePayment($p))
            ->values();

        $activeLots = CreditLot::where('workspace_id', $workspace->id)
            ->where('status', CreditLot::STATUS_ACTIVE)
            ->where('remaining_credits', '>', 0)
            ->orderBy('expires_at')
            ->get()
            ->map(fn (CreditLot $lot) => [
                'id' => $lot->id,
                'pack_code' => $lot->pack_code,
                'remaining_credits' => $lot->remaining_credits,
                'initial_credits' => $lot->initial_credits,
                'expires_at_label' => $lot->expires_at?->toFormattedDateString(),
            ])
            ->values();

        $periodStart = $sub->current_period_start;
        $usedThisPeriod = (int) UsageRecord::where('workspace_id', $workspace->id)
            ->where('status', 'succeeded')
            ->when($periodStart, fn ($q) => $q->where('created_at', '>=', $periodStart))
            ->sum('credits_charged');

        return Inertia::render('Billing/Index', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'slug' => $workspace->slug,
                'type' => $workspace->type,
                'role' => $userRole,
                'can_manage' => in_array($userRole, [WorkspaceMember::ROLE_OWNER, WorkspaceMember::ROLE_ADMIN], true),
                'is_owner' => $userRole === WorkspaceMember::ROLE_OWNER,
            ],
            'workspaces' => $userWorkspaces,
            'members' => $members,
            'subscription' => [
                'id' => $sub->id,
                'status' => $sub->status,
                'provider' => $sub->provider,
                'provider_status' => $sub->provider_status,
                'billing_interval' => $sub->billing_interval,
                'current_period_start' => $sub->current_period_start?->toIso8601String(),
                'current_period_end' => $sub->current_period_end?->toIso8601String(),
                'current_period_end_label' => $sub->current_period_end?->toFormattedDateString(),
                'cancel_at_period_end' => (bool) $sub->cancel_at_period_end,
                'cancelled_at' => $sub->cancelled_at?->toIso8601String(),
                'grace_period_ends_at_label' => $sub->grace_period_ends_at?->toFormattedDateString(),
                'in_grace_period' => (bool) ($state['in_grace_period'] ?? false),
                'pending_plan_name' => $sub->pendingPlan?->name,
                'pending_billing_interval' => $sub->pending_billing_interval,
                'is_active' => $state['is_active'],
                'denial_reason' => $state['denial_reason'],
                'has_provider_subscription' => !empty($sub->external_subscription_id),
            ],
            'currentPlan' => $sub->plan ? [
                'id' => $sub->plan->id,
                'code' => $sub->plan->code,
                'name' => $sub->plan->name,
                'description' => $sub->plan->description,
                'price_paise' => $sub->plan->price_paise,
                'annual_price_paise' => $sub->plan->annual_price_paise,
                'monthly_credits' => $sub->plan->monthly_credits,
                'project_limit' => $sub->plan->project_limit,
                'published_site_limit' => $sub->plan->published_site_limit,
                'custom_domain_limit' => $sub->plan->custom_domain_limit,
                'seat_limit' => $sub->plan->seat_limit,
                'rollover_enabled' => (bool) $sub->plan->rollover_enabled,
                'is_topup_eligible' => (bool) $sub->plan->is_topup_eligible,
                'entitlements' => $sub->plan->entitlements ?? [],
                'is_commercial_finalized' => (bool) $sub->plan->is_commercial_finalized,
            ] : null,
            'credits' => [
                'available' => $account->available_credits,
                'purchased' => $account->purchased_credits,
                'total_available' => $account->totalAvailableCredits(),
                'reserved' => $account->reserved_credits,
                'used_this_period' => $usedThisPeriod,
                'monthly_allowance' => $sub->plan?->monthly_credits,
                'rollover_enabled' => (bool) ($sub->plan?->rollover_enabled ?? false),
                'topup_expiry_months' => (int) config('credits.topup_expiry_months', 12),
                'active_lots' => $activeLots,
            ],
            'usageSummary' => [
                'projects_used' => $projectsCheck['used'],
                'projects_limit' => $projectsCheck['limit'],
                'projects_over_limit' => $projectsCheck['is_over_limit'],
                'published_used' => $publishedCheck['used'],
                'published_limit' => $publishedCheck['limit'],
                'published_over_limit' => $publishedCheck['is_over_limit'],
                'domains_used' => $domainsCheck['used'],
                'domains_limit' => $domainsCheck['limit'],
                'domains_over_limit' => $domainsCheck['is_over_limit'],
                'members_used' => $membersCheck['used'],
                'members_limit' => $membersCheck['limit'],
                'members_over_limit' => $membersCheck['is_over_limit'],
            ],
            'plans' => $plans,
            'creditPacks' => $creditPacks,
            'transactions' => $transactions,
            'usageRecords' => $usageRecords,
            'payments' => $payments,
            'operationCosts' => config('credits.operation_costs', []),
            'taxPolicy' => [
                'mode' => config('credits.tax.mode', 'excluded_pending_review'),
                'rate_bps' => (int) config('credits.tax.rate_bps', 0),
                'label' => config('credits.tax.label', 'Taxes not yet configured (pending GST review)'),
            ],
            'razorpay' => $razorpay->getConfigurationStatus(),
        ]);
    }

    public function startSubscriptionCheckout(
        Request $request,
        WorkspaceService $workspaces,
        BillingService $billing
    ): JsonResponse {
        $validated = $request->validate([
            'plan_code' => ['required', 'string', 'in:pro,agency'],
            'interval' => ['required', 'string', 'in:monthly,annual'],
            'idempotency_key' => ['nullable', 'string', 'max:120'],
        ]);

        $workspace = $workspaces->resolveCurrentWorkspace($request->user());

        try {
            $payload = $billing->initiateSubscriptionCheckout(
                $workspace,
                $request->user(),
                $validated['plan_code'],
                $validated['interval'],
                $validated['idempotency_key'] ?? null
            );

            return response()->json(['success' => true, 'checkout' => $payload]);
        } catch (EntitlementDeniedException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 403);
        } catch (InvalidArgumentException|RuntimeException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }
    }

    public function verifySubscriptionCheckout(
        Request $request,
        WorkspaceService $workspaces,
        BillingService $billing
    ): JsonResponse {
        $validated = $request->validate([
            'payment_transaction_id' => ['required', 'integer'],
            'razorpay_payment_id' => ['required', 'string', 'max:120'],
            'razorpay_signature' => ['required', 'string', 'max:255'],
        ]);

        $workspace = $workspaces->resolveCurrentWorkspace($request->user());

        try {
            $tx = $billing->verifySubscriptionCallback(
                $workspace,
                $request->user(),
                (int) $validated['payment_transaction_id'],
                $validated['razorpay_payment_id'],
                $validated['razorpay_signature']
            );

            return response()->json([
                'success' => true,
                'status' => $tx->status,
                'payment' => $this->serializePayment($tx),
                'message' => $tx->status === PaymentTransaction::STATUS_PAID
                    ? 'Subscription verified and active.'
                    : 'Payment received — awaiting final provider activation confirmation.',
            ]);
        } catch (EntitlementDeniedException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 403);
        } catch (InvalidArgumentException|RuntimeException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }
    }

    public function startTopUpCheckout(
        Request $request,
        WorkspaceService $workspaces,
        BillingService $billing
    ): JsonResponse {
        $validated = $request->validate([
            'pack_code' => ['required', 'string', 'max:60'],
            'idempotency_key' => ['nullable', 'string', 'max:120'],
        ]);

        $workspace = $workspaces->resolveCurrentWorkspace($request->user());

        try {
            $payload = $billing->initiateCreditTopUpCheckout(
                $workspace,
                $request->user(),
                $validated['pack_code'],
                $validated['idempotency_key'] ?? null
            );

            return response()->json(['success' => true, 'checkout' => $payload]);
        } catch (EntitlementDeniedException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 403);
        } catch (InvalidArgumentException|RuntimeException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }
    }

    public function verifyTopUpCheckout(
        Request $request,
        WorkspaceService $workspaces,
        BillingService $billing
    ): JsonResponse {
        $validated = $request->validate([
            'payment_transaction_id' => ['required', 'integer'],
            'razorpay_payment_id' => ['required', 'string', 'max:120'],
            'razorpay_signature' => ['required', 'string', 'max:255'],
        ]);

        $workspace = $workspaces->resolveCurrentWorkspace($request->user());

        try {
            $tx = $billing->verifyCreditTopUpCallback(
                $workspace,
                $request->user(),
                (int) $validated['payment_transaction_id'],
                $validated['razorpay_payment_id'],
                $validated['razorpay_signature']
            );

            return response()->json([
                'success' => true,
                'status' => $tx->status,
                'payment' => $this->serializePayment($tx),
                'message' => $tx->status === PaymentTransaction::STATUS_PAID
                    ? 'Payment captured and credits added to your workspace.'
                    : 'Payment received — verifying capture status with Razorpay.',
            ]);
        } catch (EntitlementDeniedException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 403);
        } catch (InvalidArgumentException|RuntimeException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }
    }

    public function scheduleDowngrade(
        Request $request,
        WorkspaceService $workspaces,
        BillingService $billing
    ): RedirectResponse {
        $validated = $request->validate([
            'plan_code' => ['required', 'string', 'in:free,pro'],
            'interval' => ['nullable', 'string', 'in:monthly,annual'],
        ]);

        $workspace = $workspaces->resolveCurrentWorkspace($request->user());

        try {
            $billing->scheduleDowngrade(
                $workspace,
                $request->user(),
                $validated['plan_code'],
                $validated['interval'] ?? 'monthly'
            );
        } catch (EntitlementDeniedException $e) {
            abort(403, $e->getMessage());
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['plan' => $e->getMessage()]);
        }

        return back()->with('success', 'Downgrade scheduled for the end of your current billing period. Existing resources are preserved.');
    }

    public function syncSubscription(
        Request $request,
        WorkspaceService $workspaces,
        SubscriptionService $subscriptions,
        RazorpayService $razorpay,
        BillingService $billing
    ): RedirectResponse {
        $workspace = $workspaces->resolveCurrentWorkspace($request->user());
        $sub = $subscriptions->ensureWorkspaceSubscription($workspace, $request->user());

        if ($sub->external_subscription_id && $razorpay->isConfigured()) {
            try {
                $remote = $razorpay->fetchSubscription($sub->external_subscription_id);
                $billing->syncWorkspaceSubscriptionFromProvider($workspace, null, $remote);
                return back()->with('success', 'Subscription status synced with Razorpay Test Mode.');
            } catch (RuntimeException $e) {
                return back()->withErrors(['subscription' => $e->getMessage()]);
            }
        }

        $subscriptions->syncPeriodAndLazyRenewal($workspace);

        return back()->with('success', 'Workspace subscription status refreshed.');
    }

    public function payments(Request $request, WorkspaceService $workspaces): JsonResponse
    {
        $workspace = $workspaces->resolveCurrentWorkspace($request->user());
        $paginator = PaymentTransaction::where('workspace_id', $workspace->id)
            ->latest('id')
            ->paginate(20);

        return response()->json([
            'data' => collect($paginator->items())->map(fn (PaymentTransaction $p) => $this->serializePayment($p))->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function ledger(Request $request, WorkspaceService $workspaces): JsonResponse
    {
        $workspace = $workspaces->resolveCurrentWorkspace($request->user());
        $type = $request->query('type');

        $query = CreditTransaction::where('workspace_id', $workspace->id)
            ->with('actor:id,name')
            ->latest('id');

        if (is_string($type) && $type !== '' && $type !== 'all') {
            $query->where('type', $type);
        }

        $paginator = $query->paginate(20);

        return response()->json([
            'data' => collect($paginator->items())->map(fn (CreditTransaction $tx) => $this->serializeTransaction($tx))->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function usage(Request $request, WorkspaceService $workspaces): JsonResponse
    {
        $workspace = $workspaces->resolveCurrentWorkspace($request->user());
        $status = $request->query('status');

        $query = UsageRecord::where('workspace_id', $workspace->id)
            ->with(['user:id,name', 'project:id,name'])
            ->latest('id');

        if (is_string($status) && $status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        $paginator = $query->paginate(20);

        return response()->json([
            'data' => collect($paginator->items())->map(fn (UsageRecord $u) => $this->serializeUsage($u))->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function switchWorkspace(Request $request, WorkspaceService $workspaces): RedirectResponse
    {
        $validated = $request->validate([
            'workspace_id' => ['required', 'integer'],
        ]);

        $workspace = Workspace::find($validated['workspace_id']);
        if (!$workspace || !$workspaces->isMember($request->user(), $workspace)) {
            abort(403, 'Unauthorized workspace switch.');
        }

        $workspaces->switchWorkspace($request->user(), $workspace);

        return back()->with('success', "Switched workspace to {$workspace->name}.");
    }

    public function createAgencyWorkspace(Request $request, WorkspaceService $workspaces): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
        ]);

        try {
            $workspace = $workspaces->createAgencyWorkspace($request->user(), $validated['name']);
        } catch (EntitlementDeniedException|InvalidArgumentException $e) {
            return back()->withErrors(['workspace' => $e->getMessage()]);
        }

        return back()->with('success', "Agency workspace \"{$workspace->name}\" created.");
    }

    public function addMember(Request $request, WorkspaceService $workspaces): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'role' => ['required', 'string', 'in:admin,editor,viewer'],
        ]);

        $workspace = $workspaces->resolveCurrentWorkspace($request->user());

        try {
            $workspaces->addMemberByEmail($workspace, $request->user(), $validated['email'], $validated['role']);
        } catch (EntitlementDeniedException|InvalidArgumentException $e) {
            return back()->withErrors(['member' => $e->getMessage()]);
        }

        return back()->with('success', 'Workspace member added.');
    }

    public function updateMemberRole(
        Request $request,
        WorkspaceMember $member,
        WorkspaceService $workspaces
    ): RedirectResponse {
        $validated = $request->validate([
            'role' => ['required', 'string', 'in:admin,editor,viewer'],
        ]);

        $workspace = $workspaces->resolveCurrentWorkspace($request->user());

        try {
            $workspaces->updateMemberRole($workspace, $request->user(), $member, $validated['role']);
        } catch (EntitlementDeniedException $e) {
            abort(403, $e->getMessage());
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['member' => $e->getMessage()]);
        }

        return back()->with('success', 'Member role updated.');
    }

    public function removeMember(
        Request $request,
        WorkspaceMember $member,
        WorkspaceService $workspaces
    ): RedirectResponse {
        $workspace = $workspaces->resolveCurrentWorkspace($request->user());

        try {
            $workspaces->removeMember($workspace, $request->user(), $member);
        } catch (EntitlementDeniedException $e) {
            abort(403, $e->getMessage());
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['member' => $e->getMessage()]);
        }

        return back()->with('success', 'Workspace member removed.');
    }

    public function switchPlan(
        Request $request,
        WorkspaceService $workspaces,
        PlanCatalogService $catalog,
        SubscriptionService $subscriptions
    ): RedirectResponse {
        $validated = $request->validate([
            'plan_code' => ['required', 'string', 'max:50'],
        ]);

        $workspace = $workspaces->resolveCurrentWorkspace($request->user());
        if (!$workspaces->hasAtLeastRole($request->user(), $workspace, WorkspaceMember::ROLE_OWNER)) {
            abort(403, 'Only the workspace owner can change the plan.');
        }

        $plan = $catalog->findByCode($validated['plan_code']);
        if (!$plan) {
            return back()->withErrors(['plan' => 'Selected plan was not found.']);
        }

        try {
            $subscriptions->switchToFreeOrPurchasablePlan($workspace, $plan, $request->user());
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['plan' => $e->getMessage()]);
        }

        return back()->with('success', "Workspace switched to {$plan->name}.");
    }

    public function cancelSubscription(
        Request $request,
        WorkspaceService $workspaces,
        SubscriptionService $subscriptions
    ): RedirectResponse {
        $workspace = $workspaces->resolveCurrentWorkspace($request->user());
        if (!$workspaces->hasAtLeastRole($request->user(), $workspace, WorkspaceMember::ROLE_OWNER)) {
            abort(403, 'Only the workspace owner can cancel a subscription.');
        }

        try {
            $subscriptions->scheduleCancellation($workspace, $request->user());
        } catch (InvalidArgumentException|RuntimeException $e) {
            return back()->withErrors(['subscription' => $e->getMessage()]);
        }

        return back()->with('success', 'Subscription scheduled to cancel at the end of the current billing period.');
    }

    public function resumeSubscription(
        Request $request,
        WorkspaceService $workspaces,
        SubscriptionService $subscriptions
    ): RedirectResponse {
        $workspace = $workspaces->resolveCurrentWorkspace($request->user());
        if (!$workspaces->hasAtLeastRole($request->user(), $workspace, WorkspaceMember::ROLE_OWNER)) {
            abort(403, 'Only the workspace owner can resume a subscription.');
        }

        try {
            $subscriptions->resumeCancellation($workspace, $request->user());
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['subscription' => $e->getMessage()]);
        }

        return back()->with('success', 'Subscription renewal resumed.');
    }

    protected function serializeTransaction(CreditTransaction $tx): array
    {
        return [
            'id' => $tx->id,
            'type' => $tx->type,
            'amount' => $tx->amount,
            'balance_after' => $tx->balance_after,
            'reserved_after' => $tx->reserved_after,
            'status' => $tx->status,
            'description' => $tx->description,
            'reference_type' => $tx->reference_type,
            'reference_id' => $tx->reference_id,
            'bucket' => $tx->metadata['bucket'] ?? null,
            'actor_name' => $tx->actor?->name,
            'created_at' => $tx->created_at?->toIso8601String(),
            'created_at_label' => $tx->created_at?->diffForHumans(),
        ];
    }

    protected function serializeUsage(UsageRecord $u): array
    {
        return [
            'id' => $u->id,
            'operation_type' => $u->operation_type,
            'units' => $u->units,
            'credits_charged' => $u->credits_charged,
            'status' => $u->status,
            'project_id' => $u->business_project_id,
            'project_name' => $u->project?->name,
            'actor_name' => $u->user?->name,
            'created_at' => $u->created_at?->toIso8601String(),
            'created_at_label' => $u->created_at?->diffForHumans(),
        ];
    }

    protected function serializePayment(PaymentTransaction $p): array
    {
        $snapshot = $p->item_snapshot ?? [];

        return [
            'id' => $p->id,
            'type' => $p->type,
            'provider' => $p->provider,
            'provider_mode' => $p->provider_mode,
            'provider_ref' => $p->maskedProviderReference(),
            'item_name' => $snapshot['plan_name'] ?? ($snapshot['pack_name'] ?? $p->type),
            'billing_interval' => $p->billing_interval,
            'subtotal_paise' => $p->subtotal_paise,
            'tax_paise' => $p->tax_paise,
            'amount_paise' => $p->amount_paise,
            'refunded_amount_paise' => $p->refunded_amount_paise,
            'currency' => $p->currency,
            'status' => $p->status,
            'receipt_url' => $p->receipt_url,
            'error_description' => $p->error_description,
            'created_at' => $p->created_at?->toIso8601String(),
            'created_at_label' => $p->created_at?->toFormattedDateString(),
        ];
    }
}
