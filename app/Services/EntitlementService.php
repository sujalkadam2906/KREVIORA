<?php

namespace App\Services;

use App\Exceptions\EntitlementDeniedException;
use App\Models\BusinessProject;
use App\Models\CustomDomain;
use App\Models\Subscription;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;

class EntitlementService
{
    public function __construct(
        protected SubscriptionService $subscriptions
    ) {}

    public function resolveEffectiveState(Workspace $workspace): array
    {
        $sub = $this->subscriptions->ensureWorkspaceSubscription($workspace);
        $sub->loadMissing('plan');
        $plan = $sub->plan;

        $now = now()->utc();
        $inGrace = $sub->status === Subscription::STATUS_GRACE_PERIOD
            && $sub->grace_period_ends_at
            && $now->lt($sub->grace_period_ends_at);

        $isOperational = (in_array($sub->status, [Subscription::STATUS_ACTIVE, Subscription::STATUS_CANCELLED], true)
                && $sub->current_period_end
                && $now->lt($sub->current_period_end))
            || $inGrace;

        $denialReason = match ($sub->status) {
            Subscription::STATUS_EXPIRED => 'Your workspace subscription has expired.',
            Subscription::STATUS_HALTED => 'Recurring payment failed and retries halted. Update payment or switch to Free Starter.',
            Subscription::STATUS_PAUSED => 'Your workspace subscription is currently paused.',
            Subscription::STATUS_PAST_DUE => 'Your workspace subscription is past due.',
            Subscription::STATUS_PENDING, Subscription::STATUS_PENDING_CHECKOUT, Subscription::STATUS_AUTH_PENDING => 'Your subscription checkout is pending payment verification.',
            default => !$isOperational ? 'No active subscription is available for this workspace.' : null,
        };

        $entitlements = $isOperational && $plan ? ($plan->entitlements ?? []) : [];

        return [
            'subscription' => $sub,
            'plan' => $plan,
            'is_active' => $isOperational && $plan !== null,
            'in_grace_period' => $inGrace,
            'denial_reason' => $denialReason,
            'entitlements' => $entitlements,
        ];
    }

    /**
     * @return array{allowed: bool, reason: ?string, limit: int|null, used: int, unlimited: bool, is_over_limit: bool}
     */
    public function check(Workspace $workspace, string $capability, array $context = []): array
    {
        $state = $this->resolveEffectiveState($workspace);
        if (!$state['is_active']) {
            return [
                'allowed' => false,
                'reason' => $state['denial_reason'] ?? 'Subscription inactive.',
                'limit' => 0,
                'used' => 0,
                'unlimited' => false,
                'is_over_limit' => false,
            ];
        }

        $entitlements = $state['entitlements'];
        $plan = $state['plan'];

        return match ($capability) {
            'create_project' => $this->checkLimit(
                $entitlements['max_projects'] ?? ($plan->project_limit ?? null),
                $workspace->projects()->count(),
                'Your workspace has reached its project limit. Existing projects remain preserved — upgrade your plan to create new projects.'
            ),
            'publish_site' => $this->checkPublishSite(
                $workspace,
                (bool) ($entitlements['can_publish'] ?? true),
                $entitlements['max_published_sites'] ?? ($plan->published_site_limit ?? null),
                $context['project'] ?? null
            ),
            'add_custom_domain' => $this->checkCustomDomain(
                $workspace,
                (bool) ($entitlements['can_use_custom_domain'] ?? false),
                $entitlements['max_custom_domains'] ?? ($plan->custom_domain_limit ?? null)
            ),
            'add_workspace_member' => $this->checkLimit(
                $entitlements['max_team_members'] ?? ($plan->seat_limit ?? 1),
                $workspace->members()->count(),
                'Your workspace has reached its seat limit. Upgrade to Agency Workspace to collaborate with more team members.'
            ),
            'create_agency_workspace' => $this->checkAgencyCreation($entitlements, $context['user'] ?? null),
            'buy_credit_pack' => $this->checkBoolean(
                (bool) ($entitlements['can_buy_credit_packs'] ?? ($plan->is_topup_eligible ?? false)),
                'One-time credit top-up packs are available on Individual Pro and Agency Workspace plans.'
            ),
            'ai_generation' => $this->checkBoolean(
                (bool) ($entitlements['ai_generation_enabled'] ?? true),
                'AI website generation is disabled on your current plan.'
            ),
            'ai_fact_extraction' => $this->checkBoolean(
                (bool) ($entitlements['ai_fact_extraction_enabled'] ?? true),
                'AI fact extraction is disabled on your current plan.'
            ),
            'upload_documents' => $this->checkBoolean(
                (bool) ($entitlements['can_upload_documents'] ?? true),
                'Document uploads are disabled on your current plan.'
            ),
            default => $this->checkBoolean(
                (bool) ($entitlements[$capability] ?? false),
                "Feature [{$capability}] is not enabled on your current plan."
            ),
        };
    }

    public function assert(Workspace $workspace, string $capability, array $context = []): void
    {
        $result = $this->check($workspace, $capability, $context);
        if (!$result['allowed']) {
            throw new EntitlementDeniedException($capability, $result['reason'] ?? 'Entitlement denied.');
        }
    }

    protected function checkPublishSite(Workspace $workspace, bool $enabled, ?int $limit, mixed $project): array
    {
        if (!$enabled) {
            return $this->checkBoolean(false, 'Publishing is disabled on your current plan.');
        }

        // Republishing an already-published site does NOT consume an additional slot
        if ($project instanceof BusinessProject && $project->is_published) {
            return [
                'allowed' => true,
                'reason' => null,
                'limit' => $limit,
                'used' => $workspace->projects()->where('is_published', true)->count(),
                'unlimited' => $limit === null,
                'is_over_limit' => $limit !== null && $workspace->projects()->where('is_published', true)->count() > $limit,
            ];
        }

        $used = $workspace->projects()->where('is_published', true)->count();

        return $this->checkLimit(
            $limit,
            $used,
            'Your workspace has reached its published website limit. Unpublish another site or upgrade your plan to publish this site.'
        );
    }

    protected function checkCustomDomain(Workspace $workspace, bool $enabled, ?int $limit): array
    {
        if (!$enabled) {
            return [
                'allowed' => false,
                'reason' => 'Custom domains are not enabled on your current plan.',
                'limit' => 0,
                'used' => 0,
                'unlimited' => false,
                'is_over_limit' => false,
            ];
        }

        $projectIds = $workspace->projects()->pluck('id');
        $used = $projectIds->isEmpty()
            ? 0
            : CustomDomain::whereIn('business_project_id', $projectIds)->count();

        return $this->checkLimit(
            $limit,
            $used,
            'Your workspace has reached its custom domain limit. Existing domains remain intact — upgrade your plan to add another.'
        );
    }

    protected function checkBoolean(bool $enabled, string $deniedMessage): array
    {
        return [
            'allowed' => $enabled,
            'reason' => $enabled ? null : $deniedMessage,
            'limit' => null,
            'used' => 0,
            'unlimited' => $enabled,
            'is_over_limit' => false,
        ];
    }

    protected function checkLimit(?int $limit, int $used, string $limitMessage): array
    {
        if ($limit === null) {
            return [
                'allowed' => true,
                'reason' => null,
                'limit' => null,
                'used' => $used,
                'unlimited' => true,
                'is_over_limit' => false,
            ];
        }

        return [
            'allowed' => $used < $limit,
            'reason' => $used < $limit ? null : $limitMessage,
            'limit' => $limit,
            'used' => $used,
            'unlimited' => false,
            'is_over_limit' => $used > $limit,
        ];
    }

    protected function checkAgencyCreation(array $entitlements, mixed $user): array
    {
        $enabled = (bool) ($entitlements['can_use_agency_workspace'] ?? false);
        if (!$enabled) {
            return [
                'allowed' => false,
                'reason' => 'Dedicated agency workspaces require the Agency Workspace plan.',
                'limit' => 1,
                'used' => $user instanceof User ? $user->workspaces()->count() : 1,
                'unlimited' => false,
                'is_over_limit' => false,
            ];
        }

        $maxWorkspaces = $entitlements['max_workspaces'] ?? null;
        $ownedCount = $user instanceof User
            ? WorkspaceMember::where('user_id', $user->id)->where('role', WorkspaceMember::ROLE_OWNER)->count()
            : 1;

        return $this->checkLimit(
            $maxWorkspaces,
            $ownedCount,
            'You have reached the maximum number of workspaces allowed on your plan.'
        );
    }
}
