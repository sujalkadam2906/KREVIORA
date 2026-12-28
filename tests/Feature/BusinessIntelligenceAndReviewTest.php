<?php

namespace Tests\Feature;

use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Models\BusinessProject;
use App\Models\User;
use App\Services\BusinessIntelligenceService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BusinessIntelligenceAndReviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_add_edit_approve_and_reject_facts_while_other_user_is_blocked(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $owner->id,
            'name' => 'Atlas Studio',
            'city' => 'Pune',
            'slug' => 'atlas-studio',
            'status' => 'needs_review',
        ]);

        // Intruder blocked from adding fact
        $this->actingAs($intruder)
            ->post(route('projects.facts.store', $project), [
                'fact_type' => 'pricing',
                'fact_key' => 'consultation_fee',
                'fact_value' => '₹1,500',
            ])
            ->assertStatus(403);

        // Owner adds verified fact
        $this->actingAs($owner)
            ->post(route('projects.facts.store', $project), [
                'fact_type' => 'pricing',
                'fact_key' => 'consultation fee',
                'fact_value' => '₹1,500 per session',
            ])
            ->assertRedirect();

        $fact = BusinessFact::where('business_project_id', $project->id)
            ->where('fact_key', 'consultation_fee')
            ->firstOrFail();
        $this->assertEquals('confirmed', $fact->status);
        $this->assertTrue($fact->user_confirmed);
        $this->assertEquals('Direct Owner Entry', $fact->source_label);

        // Intruder blocked from editing fact
        $this->actingAs($intruder)
            ->patch(route('projects.facts.update', [$project, $fact]), [
                'fact_value' => 'Hacked',
            ])
            ->assertStatus(403);

        // Owner edits and rejects, then re-approves
        $this->actingAs($owner)
            ->patch(route('projects.facts.update', [$project, $fact]), [
                'fact_value' => '₹2,000 per session',
                'status' => 'rejected',
            ])
            ->assertRedirect();

        $fact->refresh();
        $this->assertEquals('₹2,000 per session', $fact->fact_value);
        $this->assertEquals('rejected', $fact->status);
        $this->assertFalse($fact->user_confirmed);

        $this->actingAs($owner)
            ->patch(route('projects.facts.update', [$project, $fact]), [
                'status' => 'confirmed',
            ])
            ->assertRedirect();

        $fact->refresh();
        $this->assertEquals('confirmed', $fact->status);
        $this->assertTrue($fact->user_confirmed);
    }

    public function test_review_returns_structured_profile_provenance_assets_research_and_handoff(): void
    {
        $owner = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $owner->id,
            'name' => 'Verde Roasters',
            'city' => 'Austin',
            'category' => 'Coffee Roastery',
            'slug' => 'verde-roasters',
            'status' => 'needs_review',
            'links' => ['https://verderoasters.example.com'],
        ]);

        $pdf = BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_name' => 'menu.pdf',
            'file_type' => 'pdf',
            'file_size' => 12345,
            'status' => 'processed',
            'metadata' => ['sha256' => 'abc123'],
        ]);

        $url = BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_name' => 'verderoasters.example.com',
            'file_type' => 'url',
            'source_url' => 'https://verderoasters.example.com',
            'status' => 'processed',
        ]);

        // Duplicate image pair (exact sha256) + 1 unreadable asset
        BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_name' => 'hero-a.jpg',
            'file_type' => 'image',
            'mime_type' => 'image/jpeg',
            'file_size' => 50000,
            'status' => 'processed',
            'metadata' => ['sha256' => 'samehash999', 'width' => 1200, 'height' => 800, 'category' => 'hero', 'is_usable' => true],
        ]);
        BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_name' => 'hero-b.jpg',
            'file_type' => 'image',
            'mime_type' => 'image/jpeg',
            'file_size' => 50000,
            'status' => 'processed',
            'metadata' => ['sha256' => 'samehash999', 'width' => 1200, 'height' => 800, 'category' => 'hero', 'is_usable' => true],
        ]);
        BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_name' => 'broken.png',
            'file_type' => 'image',
            'mime_type' => 'image/png',
            'file_size' => 0,
            'status' => 'corrupted_image',
            'metadata' => ['is_usable' => false],
        ]);

        BusinessFact::create([
            'business_project_id' => $project->id,
            'business_evidence_id' => $pdf->id,
            'fact_type' => 'pricing',
            'fact_key' => 'espresso_price',
            'fact_value' => '$4.50',
            'source_label' => 'Document: menu.pdf',
            'status' => 'needs_review',
            'user_confirmed' => false,
        ]);

        BusinessFact::create([
            'business_project_id' => $project->id,
            'business_evidence_id' => $url->id,
            'fact_type' => 'contact',
            'fact_key' => 'phone',
            'fact_value' => '555-0199',
            'source_label' => 'https://verderoasters.example.com',
            'status' => 'conflicting',
            'conflict_explanation' => 'Mismatch with intake phone.',
            'user_confirmed' => false,
        ]);

        BusinessFact::create([
            'business_project_id' => $project->id,
            'fact_type' => 'identity',
            'fact_key' => 'name',
            'fact_value' => 'Verde Roasters',
            'source_label' => 'Direct Owner Intake',
            'status' => 'confirmed',
            'user_confirmed' => true,
        ]);

        $response = $this->actingAs($owner)->get(route('projects.review', $project));

        $response->assertOk()->assertInertia(fn ($page) => $page
            ->component('Projects/Review')
            ->has('facts', 3)
            ->where('facts.0.provenance', BusinessIntelligenceService::PROVENANCE_FILE)
            ->where('facts.1.provenance', BusinessIntelligenceService::PROVENANCE_EXTERNAL)
            ->where('facts.2.provenance', BusinessIntelligenceService::PROVENANCE_OWNER)
            ->where('assetInventory.duplicate_detection_method', 'exact_sha256')
            ->where('assetInventory.perceptual_dedupe_enabled', false)
            ->where('assetInventory.exact_duplicate_count', 2)
            ->where('assetInventory.low_quality_or_unusable_count', 1)
            ->where('researchBoundary.live_search_enabled', false)
            ->where('researchBoundary.protection_policy.never_overwrites_owner_confirmed', true)
            ->where('researchBoundary.sources.0.conflict_count', 1)
            ->where('designHandoff.contract_version', '1.0')
            ->where('designHandoff.rendering_mode', 'structured_blueprint_controlled_renderer')
            ->has('designHandoff.verified_facts', 1)
            ->has('designHandoff.unresolved_conflicts', 1)
        );
    }

    public function test_confirm_facts_locks_canonical_theme_and_redirects_to_generation(): void
    {
        $owner = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $owner->id,
            'name' => 'Lock Theme Co',
            'city' => 'Pune',
            'slug' => 'lock-theme-co',
            'status' => 'needs_review',
        ]);

        $this->actingAs($owner)
            ->post(route('projects.confirm-facts', $project), [
                'theme' => 'editorial-botanical',
            ])
            ->assertRedirect(route('projects.generation', $project));

        $project->refresh();
        $this->assertEquals('editorial-botanical', $project->theme_settings['theme']);
        $this->assertTrue($project->theme_settings['user_customized']);
        $this->assertEquals('ready_to_edit', $project->status);
    }
}
