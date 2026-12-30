<?php

namespace App\Services;

use App\Exceptions\EntitlementDeniedException;
use App\Models\BusinessProject;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

class WorkspaceService
{
    public const ROLE_HIERARCHY = [
        WorkspaceMember::ROLE_VIEWER => 1,
        WorkspaceMember::ROLE_EDITOR => 2,
        WorkspaceMember::ROLE_ADMIN => 3,
        WorkspaceMember::ROLE_OWNER => 4,
    ];

    public function __construct(
        protected SubscriptionService $subscriptions
    ) {}

    /**
     * Ensure the user has a personal workspace, owner membership, active free
     * subscription, and credit account. Safe to call repeatedly (idempotent).
     */
    public function ensurePersonalWorkspaceForUser(User $user): Workspace
    {
        $existing = Workspace::where('owner_user_id', $user->id)
            ->where('type', 'personal')
            ->first();

        if ($existing) {
            WorkspaceMember::firstOrCreate(
                ['workspace_id' => $existing->id, 'user_id' => $user->id],
                ['role' => WorkspaceMember::ROLE_OWNER, 'joined_at' => now()->utc()]
            );

            $this->subscriptions->ensureWorkspaceSubscription($existing, $user);

            if (!$user->current_workspace_id) {
                $user->forceFill(['current_workspace_id' => $existing->id])->save();
            }

            // Ensure any legacy projects owned by this user without a workspace are attached cleanly
            BusinessProject::where('user_id', $user->id)
                ->whereNull('workspace_id')
                ->update(['workspace_id' => $existing->id]);

            return $existing;
        }

        return DB::transaction(function () use ($user) {
            $baseSlug = Str::slug($user->name . '-' . $user->id) ?: ('workspace-' . $user->id);
            $slug = $baseSlug;
            $counter = 1;
            while (Workspace::where('slug', $slug)->exists()) {
                $slug = "{$baseSlug}-{$counter}";
                $counter++;
            }

            $workspace = Workspace::create([
                'name' => trim($user->name) !== '' ? "{$user->name}'s Workspace" : 'Personal Workspace',
                'slug' => $slug,
                'type' => 'personal',
                'owner_user_id' => $user->id,
            ]);

            WorkspaceMember::create([
                'workspace_id' => $workspace->id,
                'user_id' => $user->id,
                'role' => WorkspaceMember::ROLE_OWNER,
                'joined_at' => now()->utc(),
            ]);

            $this->subscriptions->ensureWorkspaceSubscription($workspace, $user);

            if (!$user->current_workspace_id) {
                $user->forceFill(['current_workspace_id' => $workspace->id])->save();
            }

            BusinessProject::where('user_id', $user->id)
                ->whereNull('workspace_id')
                ->update(['workspace_id' => $workspace->id]);

            return $workspace;
        });
    }

    /**
     * Resolve the active workspace for a user, ensuring personal workspace exists.
     */
    public function resolveCurrentWorkspace(User $user): Workspace
    {
        $personal = $this->ensurePersonalWorkspaceForUser($user);

        if ($user->current_workspace_id && $user->current_workspace_id !== $personal->id) {
            $current = Workspace::find($user->current_workspace_id);
            if ($current && $this->isMember($user, $current)) {
                $this->subscriptions->ensureWorkspaceSubscription($current, $user);
                return $current;
            }
            $user->forceFill(['current_workspace_id' => $personal->id])->save();
        }

        return $personal;
    }

    public function switchWorkspace(User $user, Workspace $workspace): Workspace
    {
        if (!$this->isMember($user, $workspace)) {
            throw new EntitlementDeniedException('workspace_access', 'You are not a member of that workspace.');
        }

        $user->forceFill(['current_workspace_id' => $workspace->id])->save();
        $this->subscriptions->ensureWorkspaceSubscription($workspace, $user);

        return $workspace;
    }

    public function createAgencyWorkspace(User $owner, string $name): Workspace
    {
        $current = $this->resolveCurrentWorkspace($owner);
        $entitlements = app(EntitlementService::class);
        $entitlements->assert($current, 'create_agency_workspace', ['user' => $owner]);

        $cleanName = trim($name);
        if ($cleanName === '') {
            throw new InvalidArgumentException('Workspace name is required.');
        }

        return DB::transaction(function () use ($owner, $cleanName, $current) {
            $baseSlug = Str::slug($cleanName) ?: 'agency-workspace';
            $slug = $baseSlug;
            $counter = 1;
            while (Workspace::where('slug', $slug)->exists()) {
                $slug = "{$baseSlug}-{$counter}";
                $counter++;
            }

            $workspace = Workspace::create([
                'name' => $cleanName,
                'slug' => $slug,
                'type' => 'agency',
                'owner_user_id' => $owner->id,
            ]);

            WorkspaceMember::create([
                'workspace_id' => $workspace->id,
                'user_id' => $owner->id,
                'role' => WorkspaceMember::ROLE_OWNER,
                'joined_at' => now()->utc(),
            ]);

            // Inherit the owner's active agency plan if applicable, otherwise start on free
            $ownerSub = $this->subscriptions->ensureWorkspaceSubscription($current, $owner);
            $agencyPlan = ($ownerSub->plan && ($ownerSub->plan->entitlement('can_use_agency_workspace', false)))
                ? $ownerSub->plan
                : app(PlanCatalogService::class)->getFreePlan();

            $this->subscriptions->provisionSubscriptionForPlan($workspace, $agencyPlan, $owner);
            $owner->forceFill(['current_workspace_id' => $workspace->id])->save();

            return $workspace;
        });
    }

    public function isMember(User $user, Workspace $workspace): bool
    {
        return WorkspaceMember::where('workspace_id', $workspace->id)
            ->where('user_id', $user->id)
            ->exists();
    }

    public function getRole(User $user, Workspace $workspace): ?string
    {
        return WorkspaceMember::where('workspace_id', $workspace->id)
            ->where('user_id', $user->id)
            ->value('role');
    }

    public function hasAtLeastRole(User $user, Workspace $workspace, string $minimumRole): bool
    {
        $role = $this->getRole($user, $workspace);
        if (!$role) {
            return false;
        }
        return (self::ROLE_HIERARCHY[$role] ?? 0) >= (self::ROLE_HIERARCHY[$minimumRole] ?? 99);
    }

    /**
     * Backward-compatible project authorization supporting both personal
     * legacy ownership and workspace-based role access.
     */
    public function canAccessProject(User $user, BusinessProject $project, string $ability = 'view'): bool
    {
        $minimumRole = match ($ability) {
            'view' => WorkspaceMember::ROLE_VIEWER,
            'edit' => WorkspaceMember::ROLE_EDITOR,
            'publish', 'manage', 'delete' => WorkspaceMember::ROLE_ADMIN,
            default => WorkspaceMember::ROLE_EDITOR,
        };

        if ($project->workspace_id) {
            $workspace = Workspace::find($project->workspace_id);
            if ($workspace) {
                if ($this->hasAtLeastRole($user, $workspace, $minimumRole)) {
                    return true;
                }
                return false;
            }
        }

        // Legacy fallback when workspace_id is null
        return $project->user_id === $user->id;
    }

    public function addMemberByEmail(Workspace $workspace, User $actor, string $email, string $role): WorkspaceMember
    {
        if (!$this->hasAtLeastRole($actor, $workspace, WorkspaceMember::ROLE_ADMIN)) {
            throw new EntitlementDeniedException('workspace_manage_members', 'Only workspace owners or admins can manage members.');
        }

        if (!in_array($role, [WorkspaceMember::ROLE_ADMIN, WorkspaceMember::ROLE_EDITOR, WorkspaceMember::ROLE_VIEWER], true)) {
            throw new InvalidArgumentException('Invalid member role selected.');
        }

        app(EntitlementService::class)->assert($workspace, 'add_workspace_member');

        $target = User::where('email', strtolower(trim($email)))->first();
        if (!$target) {
            throw new InvalidArgumentException('No registered KREVIORA user was found with that email address.');
        }

        $existing = WorkspaceMember::where('workspace_id', $workspace->id)
            ->where('user_id', $target->id)
            ->first();
        if ($existing) {
            throw new InvalidArgumentException('This user is already a member of the workspace.');
        }

        return WorkspaceMember::create([
            'workspace_id' => $workspace->id,
            'user_id' => $target->id,
            'role' => $role,
            'joined_at' => now()->utc(),
        ]);
    }

    public function updateMemberRole(Workspace $workspace, User $actor, WorkspaceMember $member, string $role): WorkspaceMember
    {
        if ($member->workspace_id !== $workspace->id) {
            throw new EntitlementDeniedException('workspace_manage_members', 'Member does not belong to this workspace.');
        }

        if (!$this->hasAtLeastRole($actor, $workspace, WorkspaceMember::ROLE_OWNER)) {
            throw new EntitlementDeniedException('workspace_manage_members', 'Only the workspace owner can change member roles.');
        }

        if (!in_array($role, [WorkspaceMember::ROLE_ADMIN, WorkspaceMember::ROLE_EDITOR, WorkspaceMember::ROLE_VIEWER], true)) {
            throw new InvalidArgumentException('Invalid role specified.');
        }

        // Last-owner protection
        if ($member->role === WorkspaceMember::ROLE_OWNER && $role !== WorkspaceMember::ROLE_OWNER) {
            $ownerCount = WorkspaceMember::where('workspace_id', $workspace->id)
                ->where('role', WorkspaceMember::ROLE_OWNER)
                ->count();
            if ($ownerCount <= 1) {
                throw new InvalidArgumentException('Cannot demote the last owner of a workspace. Transfer ownership first.');
            }
        }

        $member->update(['role' => $role]);

        return $member->fresh();
    }

    public function removeMember(Workspace $workspace, User $actor, WorkspaceMember $member): void
    {
        if ($member->workspace_id !== $workspace->id) {
            throw new EntitlementDeniedException('workspace_manage_members', 'Member does not belong to this workspace.');
        }

        if (!$this->hasAtLeastRole($actor, $workspace, WorkspaceMember::ROLE_ADMIN)) {
            throw new EntitlementDeniedException('workspace_manage_members', 'Only workspace owners or admins can remove members.');
        }

        if ($member->role === WorkspaceMember::ROLE_OWNER) {
            $ownerCount = WorkspaceMember::where('workspace_id', $workspace->id)
                ->where('role', WorkspaceMember::ROLE_OWNER)
                ->count();
            if ($ownerCount <= 1) {
                throw new InvalidArgumentException('The workspace must retain at least one owner.');
            }
        }

        $removedUserId = $member->user_id;
        $member->delete();

        // If removed user had this workspace selected, revert them to their personal workspace
        $removedUser = User::find($removedUserId);
        if ($removedUser && $removedUser->current_workspace_id === $workspace->id) {
            $personal = Workspace::where('owner_user_id', $removedUser->id)->where('type', 'personal')->first();
            $removedUser->forceFill(['current_workspace_id' => $personal?->id])->save();
        }
    }
}
