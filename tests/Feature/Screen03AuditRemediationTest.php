<?php

namespace Tests\Feature;

use App\Models\BusinessProject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Screen03AuditRemediationTest extends TestCase
{
    use RefreshDatabase;

    public function test_save_draft_rejects_nonexistent_or_unauthorized_project_id_instead_of_creating_duplicate(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $otherProject = BusinessProject::create([
            'user_id' => $other->id,
            'name' => 'Other Bakery',
            'city' => 'Pune',
            'slug' => 'other-bakery-s03',
            'status' => 'draft',
        ]);

        // Non-existent draft ID returns 404 and creates nothing
        $this->actingAs($owner)
            ->postJson(route('projects.save-draft'), [
                'project_id' => 999999,
                'name' => 'Ghost Draft',
                'city' => 'Pune',
            ])
            ->assertStatus(404)
            ->assertJsonPath('success', false);

        // Unauthorized draft ID returns 403 and does not mutate or duplicate
        $this->actingAs($owner)
            ->postJson(route('projects.save-draft'), [
                'project_id' => $otherProject->id,
                'name' => 'Hijack Attempt',
                'city' => 'Pune',
            ])
            ->assertStatus(403);

        $this->assertEquals(0, BusinessProject::where('user_id', $owner->id)->count());
        $this->assertEquals('Other Bakery', $otherProject->fresh()->name);
    }

    public function test_scheme_less_urls_are_normalized_and_ssrf_targets_still_rejected(): void
    {
        $user = User::factory()->create();

        // Valid scheme-less domain gets normalized to https://
        $draft = $this->actingAs($user)->postJson(route('projects.save-draft'), [
            'name' => 'Normalized Link Cafe',
            'city' => 'Mumbai',
            'links' => ['normalizedcafe.example.com'],
        ])->assertOk();

        $project = BusinessProject::findOrFail($draft->json('project_id'));
        $this->assertSame(['https://normalizedcafe.example.com'], $project->links);

        // Scheme-less localhost or private IP is still blocked by SSRF guard
        $this->actingAs($user)->post(route('projects.store'), [
            'name' => 'Blocked SSRF Test',
            'city' => 'Mumbai',
            'links' => ['127.0.0.1:8080/secret'],
        ])->assertSessionHasErrors('links.0');
    }

    public function test_upload_first_mode_persists_theme_and_saved_evidence_on_edit_resume(): void
    {
        $user = User::factory()->create();
        Storage::fake('local');

        $pdf = UploadedFile::fake()->create('catalog.pdf', 120, 'application/pdf');

        $this->actingAs($user)->post(route('projects.store'), [
            'name' => 'Oak & Ember Roasters',
            'city' => 'Bengaluru',
            'onboarding_mode' => 'upload_first',
            'preferred_theme' => 'bold-contemporary',
            'files' => [$pdf],
        ])->assertRedirect();

        $project = BusinessProject::where('name', 'Oak & Ember Roasters')->firstOrFail();
        $this->assertSame('upload_first', $project->onboarding_mode);
        $this->assertSame('bold-contemporary', $project->theme_settings['theme'] ?? null);

        // Resuming Edit Intake preserves mode, theme, and saved evidence list
        $this->actingAs($user)
            ->get(route('projects.edit', $project))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Projects/Create')
                ->where('isEditing', true)
                ->where('project.onboarding_mode', 'upload_first')
                ->where('project.theme_settings.theme', 'bold-contemporary')
                ->has('existingFiles', 1)
                ->where('existingFiles.0.name', 'catalog.pdf')
            );
    }
}
