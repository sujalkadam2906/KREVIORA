<?php

namespace App\Http\Middleware;

use App\Services\CreditLedgerService;
use App\Services\EntitlementService;
use App\Services\WorkspaceService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user(),
            ],
            'billing' => function () use ($request) {
                $user = $request->user();
                if (!$user) {
                    return null;
                }

                $workspaces = app(WorkspaceService::class);
                $entitlements = app(EntitlementService::class);
                $ledger = app(CreditLedgerService::class);

                $workspace = $workspaces->resolveCurrentWorkspace($user);
                $state = $entitlements->resolveEffectiveState($workspace);
                $account = $ledger->ensureAccount($workspace);

                return [
                    'workspace' => [
                        'id' => $workspace->id,
                        'name' => $workspace->name,
                        'type' => $workspace->type,
                        'role' => $workspaces->getRole($user, $workspace) ?? 'viewer',
                    ],
                    'plan' => $state['plan'] ? [
                        'code' => $state['plan']->code,
                        'name' => $state['plan']->name,
                    ] : null,
                    'subscription_status' => $state['subscription']->status,
                    'credits' => [
                        'available' => $account->totalAvailableCredits(),
                        'included_available' => $account->available_credits,
                        'purchased_available' => $account->purchased_credits,
                        'reserved' => $account->reserved_credits,
                        'monthly_allowance' => $state['plan']?->monthly_credits,
                    ],
                    'entitlements' => $state['entitlements'],
                    'operation_costs' => config('credits.operation_costs', []),
                ];
            },
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warnings' => fn () => $request->session()->get('warnings', []),
            ],
        ];
    }
}
