<?php

namespace Tests\Feature;

use App\Models\BusinessProject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_login(): void
    {
        $response = $this->get('/dashboard');

        $response->assertRedirect('/login');
    }

    public function test_authenticated_user_can_view_dashboard(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get('/dashboard');

        $response->assertStatus(200);
    }

    public function test_authenticated_user_can_view_create_project_page(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get('/projects/create');

        $response->assertStatus(200);
    }

    public function test_user_can_create_a_business_project(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/projects', [
            'name' => 'The Rustic Hearth Bakery',
            'city' => 'Portland',
            'category' => 'Bakery & Café',
            'address' => '124 Maple Street',
            'description' => 'Artisan breads and slow roast espresso.',
        ]);

        $project = BusinessProject::where('name', 'The Rustic Hearth Bakery')->first();
        $this->assertNotNull($project);
        $response->assertRedirect("/projects/{$project->id}/review");

        $this->assertDatabaseHas('business_projects', [
            'user_id' => $user->id,
            'name' => 'The Rustic Hearth Bakery',
            'city' => 'Portland',
            'status' => 'needs_review',
        ]);
    }

    public function test_user_can_duplicate_their_project(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Original Café',
            'city' => 'Portland',
            'status' => 'needs_review',
        ]);

        $response = $this->actingAs($user)->post("/projects/{$project->id}/duplicate");

        $response->assertRedirect('/dashboard');

        $this->assertDatabaseHas('business_projects', [
            'user_id' => $user->id,
            'name' => 'Original Café (Copy)',
        ]);
    }

    public function test_user_cannot_delete_another_users_project(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $project = BusinessProject::create([
            'user_id' => $userA->id,
            'name' => 'User A Business',
            'city' => 'Portland',
            'status' => 'needs_review',
        ]);

        $response = $this->actingAs($userB)->delete("/projects/{$project->id}");

        $response->assertStatus(403);
        $this->assertDatabaseHas('business_projects', ['id' => $project->id]);
    }

    public function test_dashboard_returns_scoped_metrics_and_real_activity_only(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $projectA = BusinessProject::create([
            'user_id' => $userA->id,
            'name' => 'Alpha Coffee',
            'city' => 'Austin',
            'category' => 'Cafe',
            'status' => 'published',
            'is_published' => true,
            'slug' => 'alpha-coffee',
        ]);
        $projectA->evidences()->create([
            'file_type' => 'pdf',
            'file_name' => 'menu.pdf',
            'file_size' => 2048,
        ]);
        $firstFact = $projectA->facts()->create([
            'fact_type' => 'contact',
            'fact_key' => 'phone',
            'fact_value' => '555-0100',
            'source_label' => 'menu.pdf',
            'user_confirmed' => true,
        ]);
        $projectA->facts()->create([
            'fact_type' => 'contact',
            'fact_key' => 'hours',
            'fact_value' => '8am-6pm',
            'source_label' => 'menu.pdf',
            'user_confirmed' => false,
            'conflict_with_id' => $firstFact->id,
        ]);

        // Another user's project must never leak into userA's dashboard.
        BusinessProject::create([
            'user_id' => $userB->id,
            'name' => 'Secret Bakery',
            'city' => 'Seattle',
            'status' => 'published',
            'is_published' => true,
            'slug' => 'secret-bakery',
        ]);

        $response = $this->actingAs($userA)->get('/dashboard');

        $response->assertOk()->assertInertia(fn ($page) => $page
            ->component('Dashboard')
            ->has('projects', 1)
            ->where('projects.0.name', 'Alpha Coffee')
            ->where('projects.0.public_url', route('sites.show', 'alpha-coffee'))
            ->where('metrics.total', 1)
            ->where('metrics.published', 1)
            ->where('metrics.draft', 0)
            ->where('metrics.totalSources', 1)
            ->where('metrics.totalFacts', 2)
            ->where('metrics.confirmedFacts', 1)
            ->where('metrics.totalConflicts', 1)
            ->where('metrics.storageBytes', 2048)
            ->has('activity', 3)
        );

        // New user gets empty projects and empty activity (no fabricated entries).
        $emptyUser = User::factory()->create();
        $this->actingAs($emptyUser)->get('/dashboard')->assertOk()->assertInertia(fn ($page) => $page
            ->component('Dashboard')
            ->has('projects', 0)
            ->where('metrics.total', 0)
            ->where('metrics.published', 0)
            ->where('metrics.totalSources', 0)
            ->where('metrics.totalFacts', 0)
            ->where('metrics.storageBytes', 0)
            ->has('activity', 0)
        );
    }
}
