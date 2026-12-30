<?php

namespace Tests\Feature;

use App\Exceptions\InsufficientCreditsException;
use App\Models\BusinessProject;
use App\Models\CreditAccount;
use App\Models\CreditReservation;
use App\Models\CreditTransaction;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\UsageRecord;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Services\CreditLedgerService;
use App\Services\EntitlementService;
use App\Services\GeminiService;
use App\Services\PlanCatalogService;
use App\Services\SubscriptionService;
use App\Services\WebsiteGenerationService;
use App\Services\WorkspaceService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Mockery;
use Tests\TestCase;

class Screen07SubscriptionsCreditsWorkspacesTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_user_registration_provisions_personal_workspace_free_plan_and_credits(): void
    {
        $this->post('/register', [
            'name' => 'Priya Nair',
            'email' => 'priya@example.com',
            'password' => 'SecurePass123!',
            'password_confirmation' => 'SecurePass123!',
        ])->assertRedirect(route('dashboard', absolute: false));

        $user = User::where('email', 'priya@example.com')->firstOrFail();
        $this->assertNotNull($user->current_workspace_id);

        $workspace = Workspace::findOrFail($user->current_workspace_id);
        $this->assertSame('personal', $workspace->type);
        $this->assertSame($user->id, $workspace->owner_user_id);

        $sub = Subscription::where('workspace_id', $workspace->id)->firstOrFail();
        $this->assertSame('active', $sub->status);
        $this->assertSame('free', $sub->plan->code);

        $account = CreditAccount::where('workspace_id', $workspace->id)->firstOrFail();
        $this->assertSame((int) config('credits.plans.0.monthly_credits', 50), $account->available_credits);
        $this->assertSame(0, $account->reserved_credits);

        $this->assertDatabaseHas('credit_transactions', [
            'workspace_id' => $workspace->id,
            'type' => 'grant',
            'amount' => $account->available_credits,
        ]);
    }

    public function test_legacy_user_and_project_without_workspace_are_backfilled_idempotently(): void
    {
        $user = User::factory()->create(['current_workspace_id' => null]);
        $legacyProject = BusinessProject::create([
            'user_id' => $user->id,
            'workspace_id' => null,
            'name' => 'Legacy Chai Co',
            'city' => 'Pune',
            'slug' => 'legacy-chai-co',
            'status' => 'draft',
        ]);

        $wsService = app(WorkspaceService::class);
        $ws1 = $wsService->resolveCurrentWorkspace($user);
        $ws2 = $wsService->resolveCurrentWorkspace($user->fresh());

        $this->assertSame($ws1->id, $ws2->id);
        $this->assertSame($ws1->id, $legacyProject->fresh()->workspace_id);
        $this->assertSame($ws1->id, $user->fresh()->current_workspace_id);
        $this->assertEquals(1, Workspace::where('owner_user_id', $user->id)->where('type', 'personal')->count());
        $this->assertEquals(1, CreditTransaction::where('workspace_id', $ws1->id)->where('type', 'grant')->count());
    }

    public function test_agency_workspace_creation_member_roles_and_tenant_isolation(): void
    {
        $owner = User::factory()->create();
        $editor = User::factory()->create();
        $viewer = User::factory()->create();
        $outsider = User::factory()->create();

        $wsService = app(WorkspaceService::class);
        $subService = app(SubscriptionService::class);
        $catalog = app(PlanCatalogService::class);

        $personal = $wsService->resolveCurrentWorkspace($owner);

        // Free plan cannot create agency workspaces
        $this->actingAs($owner)
            ->post(route('billing.workspaces.store'), ['name' => 'Blocked Agency'])
            ->assertSessionHasErrors('workspace');

        // Assign Agency plan (simulating admin/Screen 08 verified assignment)
        $agencyPlan = $catalog->findByCode('agency');
        $agencyPlan->update(['monthly_credits' => 200]);
        $subService->assignPlan($personal, $agencyPlan, $owner, 'test_agency_upgrade');

        // Create dedicated agency workspace
        $this->actingAs($owner)
            ->post(route('billing.workspaces.store'), ['name' => 'Beacon Digital Agency'])
            ->assertRedirect();

        $agencyWs = Workspace::where('name', 'Beacon Digital Agency')->firstOrFail();
        $this->assertSame('agency', $agencyWs->type);
        $this->assertSame($agencyWs->id, $owner->fresh()->current_workspace_id);

        // Add editor and viewer members
        $this->actingAs($owner)->post(route('billing.members.store'), [
            'email' => $editor->email,
            'role' => 'editor',
        ])->assertRedirect();

        $this->actingAs($owner)->post(route('billing.members.store'), [
            'email' => $viewer->email,
            'role' => 'viewer',
        ])->assertRedirect();

        $project = BusinessProject::create([
            'user_id' => $owner->id,
            'workspace_id' => $agencyWs->id,
            'name' => 'Client Dental Studio',
            'city' => 'Pune',
            'slug' => 'client-dental-studio',
            'status' => 'ready_to_edit',
            'sections_data' => ['sections' => ['Hero', 'Contact']],
        ]);

        // Outsider cannot switch into agency workspace or access project
        $this->actingAs($outsider)
            ->post(route('billing.workspaces.switch'), ['workspace_id' => $agencyWs->id])
            ->assertStatus(403);
        $this->actingAs($outsider)->get(route('projects.editor', $project))->assertStatus(403);

        // Viewer can view editor/review, but cannot mutate sections, publish, or delete
        $this->actingAs($viewer)->get(route('projects.editor', $project))->assertOk();
        $this->actingAs($viewer)
            ->patchJson(route('projects.update-sections', $project), ['sections_data' => ['sections' => ['Hero']]])
            ->assertStatus(403);
        $this->actingAs($viewer)
            ->post(route('projects.publish-site', $project), ['slug' => 'hijack-pub'])
            ->assertStatus(403);
        $this->actingAs($viewer)->delete(route('projects.destroy', $project))->assertStatus(403);

        // Editor can update sections, but cannot publish or delete
        $this->actingAs($editor)
            ->patchJson(route('projects.update-sections', $project), ['sections_data' => ['sections' => ['Hero', 'Contact']]])
            ->assertOk();
        $this->actingAs($editor)->delete(route('projects.destroy', $project))->assertStatus(403);

        // Last-owner protection: sole owner cannot be removed or demoted
        $ownerMember = WorkspaceMember::where('workspace_id', $agencyWs->id)
            ->where('user_id', $owner->id)
            ->firstOrFail();
        $this->actingAs($owner)
            ->patch(route('billing.members.update', $ownerMember), ['role' => 'admin'])
            ->assertSessionHasErrors('member');
        $this->actingAs($owner)
            ->delete(route('billing.members.destroy', $ownerMember))
            ->assertSessionHasErrors('member');

        // Removing editor immediately revokes project access
        $editorMember = WorkspaceMember::where('workspace_id', $agencyWs->id)
            ->where('user_id', $editor->id)
            ->firstOrFail();
        $this->actingAs($owner)->delete(route('billing.members.destroy', $editorMember))->assertRedirect();
        $this->actingAs($editor)->get(route('projects.editor', $project))->assertStatus(403);
    }

    public function test_unpriced_paid_plans_cannot_be_fake_purchased_via_self_serve(): void
    {
        $user = User::factory()->create();
        $ws = app(WorkspaceService::class)->resolveCurrentWorkspace($user);

        $this->actingAs($user)
            ->post(route('billing.subscription.switch'), ['plan_code' => 'pro'])
            ->assertSessionHasErrors('plan');

        $this->actingAs($user)
            ->post(route('billing.subscription.switch'), ['plan_code' => 'agency'])
            ->assertSessionHasErrors('plan');

        $this->assertSame('free', $ws->activeSubscription->fresh()->plan->code);
    }

    public function test_credit_reservation_settlement_idempotency_and_insufficient_balance(): void
    {
        $user = User::factory()->create();
        $ws = app(WorkspaceService::class)->resolveCurrentWorkspace($user);
        $ledger = app(CreditLedgerService::class);

        $account = $ledger->ensureAccount($ws);
        $starting = $account->available_credits; // 50

        // Reserve with explicit idempotency key (duplicate key must NOT double-charge)
        $res1 = $ledger->reserve($ws, 'website_generation', 'idem-gen-1', $user, null, 10, ['prompt' => 'SECRET_PROMPT_DO_NOT_STORE']);
        $res2 = $ledger->reserve($ws, 'website_generation', 'idem-gen-1', $user, null, 10);
        $this->assertSame($res1->id, $res2->id);

        $account->refresh();
        $this->assertSame($starting - 10, $account->available_credits);
        $this->assertSame(10, $account->reserved_credits);
        // Sensitive prompt key must be stripped from metadata
        $this->assertArrayNotHasKey('prompt', $res1->metadata ?? []);

        // Settle once (repeated settle is a safe no-op)
        $ledger->settle($res1, ['total_tokens' => 420]);
        $ledger->settle($res1, ['total_tokens' => 420]);

        $account->refresh();
        $this->assertSame($starting - 10, $account->available_credits);
        $this->assertSame(0, $account->reserved_credits);
        $this->assertEquals(1, UsageRecord::where('credit_reservation_id', $res1->id)->where('status', 'succeeded')->count());

        // Attempting to reserve more than remaining balance fails cleanly without negative balance
        $this->expectException(InsufficientCreditsException::class);
        try {
            $ledger->reserve($ws, 'website_generation', 'idem-too-much', $user, null, 999);
        } finally {
            $account->refresh();
            $this->assertGreaterThanOrEqual(0, $account->available_credits);
            $this->assertSame($starting - 10, $account->available_credits);
        }
    }

    public function test_failed_ai_generation_and_section_regeneration_refund_reserved_credits(): void
    {
        $user = User::factory()->create();
        $ws = app(WorkspaceService::class)->resolveCurrentWorkspace($user);
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'workspace_id' => $ws->id,
            'name' => 'Refund Test Bakery',
            'city' => 'Pune',
            'slug' => 'refund-test-bakery',
            'status' => 'ready_to_edit',
            'sections_data' => ['sections' => ['Hero', 'Contact']],
        ]);

        $starting = CreditAccount::where('workspace_id', $ws->id)->value('available_credits');

        // Mock WebsiteGenerationService to throw an unexpected exception
        $mockGen = Mockery::mock(WebsiteGenerationService::class);
        $mockGen->shouldReceive('generateWebsite')->once()->andThrow(new \RuntimeException('Simulated AI failure'));
        $this->app->instance(WebsiteGenerationService::class, $mockGen);

        $this->actingAs($user)
            ->post(route('projects.generate-site', $project))
            ->assertSessionHasErrors('generation');

        $account = CreditAccount::where('workspace_id', $ws->id)->firstOrFail();
        $this->assertSame($starting, $account->available_credits);
        $this->assertSame(0, $account->reserved_credits);
        $this->assertDatabaseHas('credit_transactions', [
            'workspace_id' => $ws->id,
            'type' => 'release',
            'status' => 'released',
        ]);
        $this->assertDatabaseHas('usage_records', [
            'workspace_id' => $ws->id,
            'operation_type' => 'website_generation',
            'status' => 'failed',
            'credits_charged' => 0,
        ]);

        // Now deplete credits and verify HTTP 402 on regenerateSection
        $account->update(['available_credits' => 1]);
        $this->actingAs($user)
            ->postJson(route('projects.regenerate-section', $project), [
                'section_name' => 'Hero',
                'prompt' => 'Make it warmer',
            ])
            ->assertStatus(402)
            ->assertJsonPath('code', 'insufficient_credits');
    }

    public function test_lazy_monthly_renewal_is_idempotent_non_rollover_and_clamps_month_end_dates(): void
    {
        $user = User::factory()->create();
        $ws = app(WorkspaceService::class)->resolveCurrentWorkspace($user);
        $subService = app(SubscriptionService::class);

        // Verify month-end anchor preservation: Jan 31 -> Feb 28 -> Mar 31
        $jan31 = CarbonImmutable::parse('2026-01-31 10:00:00', 'UTC');
        $febEnd = $subService->advancePeriodByMonths($jan31, 1, 31);
        $marEnd = $subService->advancePeriodByMonths($jan31, 2, 31);
        $this->assertSame('2026-02-28 10:00:00', $febEnd->format('Y-m-d H:i:s'));
        $this->assertSame('2026-03-31 10:00:00', $marEnd->format('Y-m-d H:i:s'));

        // Simulate expired period from 2 months ago with 17 unused credits remaining
        $sub = $ws->activeSubscription;
        $sub->update([
            'starts_at' => now()->utc()->subMonths(2),
            'current_period_start' => now()->utc()->subMonths(2),
            'current_period_end' => now()->utc()->subDays(5),
        ]);
        $account = CreditAccount::where('workspace_id', $ws->id)->firstOrFail();
        $account->update(['available_credits' => 17]);

        // Calling renewal twice must expire the 17 leftover credits once and grant 50 once
        $subService->syncPeriodAndLazyRenewal($ws);
        $subService->syncPeriodAndLazyRenewal($ws);

        $account->refresh();
        $this->assertSame(50, $account->available_credits);
        $this->assertDatabaseHas('credit_transactions', [
            'workspace_id' => $ws->id,
            'type' => 'expire',
            'amount' => -17,
        ]);
        $this->assertEquals(1, CreditTransaction::where('workspace_id', $ws->id)
            ->where('type', 'grant')
            ->where('reference_type', 'monthly_renewal')
            ->count());
    }

    public function test_project_and_custom_domain_entitlement_limits_and_expired_subscription_blocks(): void
    {
        $user = User::factory()->create();
        $ws = app(WorkspaceService::class)->resolveCurrentWorkspace($user);

        // Free plan allows 3 projects by default -> create 3, 4th must be blocked
        for ($i = 1; $i <= 3; $i++) {
            $this->actingAs($user)->post(route('projects.store'), [
                'name' => "Project {$i}",
                'city' => 'Pune',
            ])->assertRedirect();
        }

        $this->actingAs($user)->post(route('projects.store'), [
            'name' => 'Project 4 Over Limit',
            'city' => 'Pune',
        ])->assertSessionHasErrors('plan');

        // Free plan allows 1 custom domain per project -> 1st succeeds, 2nd blocked
        $project = BusinessProject::where('workspace_id', $ws->id)->firstOrFail();
        $this->actingAs($user)
            ->post(route('projects.domains.store', $project), ['domain' => 'first-site.example'])
            ->assertRedirect();
        $this->actingAs($user)
            ->post(route('projects.domains.store', $project), ['domain' => 'second-site.example'])
            ->assertSessionHasErrors('domain');

        // Scheduled cancellation past period end transitions subscription to expired and blocks AI/publish
        $sub = $ws->activeSubscription;
        $sub->update([
            'cancel_at_period_end' => true,
            'current_period_start' => now()->utc()->subMonth(),
            'current_period_end' => now()->utc()->subMinute(),
        ]);

        app(SubscriptionService::class)->syncPeriodAndLazyRenewal($ws);
        $this->assertSame('expired', $sub->fresh()->status);

        $this->actingAs($user)
            ->post(route('projects.generate-site', $project))
            ->assertSessionHasErrors('generation');
        $this->actingAs($user)
            ->post(route('projects.publish-site', $project), ['slug' => 'expired-pub'])
            ->assertSessionHasErrors('slug');
    }

    public function test_billing_page_and_ledger_endpoints_render_reconciled_data(): void
    {
        $user = User::factory()->create();
        $ws = app(WorkspaceService::class)->resolveCurrentWorkspace($user);

        $this->actingAs($user)
            ->get(route('billing.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Billing/Index')
                ->where('workspace.id', $ws->id)
                ->where('currentPlan.code', 'free')
                ->where('credits.available', 50)
                ->has('plans', 3)
            );

        $this->actingAs($user)
            ->getJson(route('billing.ledger', ['type' => 'grant']))
            ->assertOk()
            ->assertJsonPath('meta.total', 1);

        $this->actingAs($user)
            ->getJson(route('billing.usage'))
            ->assertOk()
            ->assertJsonPath('meta.total', 0);
    }
}
