<?php

namespace Tests\Feature;

use App\Models\BusinessProject;
use App\Models\User;
use App\Services\GeminiService;
use App\Services\WebsiteGenerationService;
use App\Services\WebsiteValidationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Screen05EngineAndEditorTest extends TestCase
{
    use RefreshDatabase;

    public function test_five_representative_categories_never_leak_bakery_items_and_measure_timing(): void
    {
        $gemini = $this->createMock(GeminiService::class);
        $gemini->method('isConfigured')->willReturn(false);

        $user = User::factory()->create();
        $service = new WebsiteGenerationService($gemini);

        $profiles = [
            'bakery' => [
                'name' => 'Hearthstone Bakery',
                'city' => 'Melbourne',
                'category' => 'Artisan Bakery',
                'description' => 'Daily sourdough loaves and seasonal pastries.',
            ],
            'architecture' => [
                'name' => 'Mercer Architecture Studio',
                'city' => 'Sydney',
                'category' => 'Architecture & Design Studio',
                'description' => 'Residential and civic spatial architecture.',
            ],
            'manufacturing' => [
                'name' => 'Apex CNC Manufacturing',
                'city' => 'Detroit',
                'category' => 'Precision Manufacturing',
                'description' => 'Tight-tolerance CNC machining and metal fabrication.',
            ],
            'restaurant' => [
                'name' => 'Osteria Verde',
                'city' => 'Austin',
                'category' => 'Italian Restaurant',
                'description' => 'Seasonal wood-fired tasting menu.',
            ],
            'professional' => [
                'name' => 'Northstar Accounting Advisory',
                'city' => 'Chicago',
                'category' => 'Financial & Legal Consulting',
                'description' => 'Fractional CFO and tax advisory for growing businesses.',
            ],
        ];

        $generatedByKey = [];
        foreach ($profiles as $key => $attrs) {
            $project = BusinessProject::create(array_merge($attrs, [
                'user_id' => $user->id,
                'slug' => "qa-{$key}",
            ]));

            $data = $service->generateWebsite($project);
            $generatedByKey[$key] = $data;

            $this->assertArrayHasKey('generation_meta', $data);
            $this->assertIsInt($data['generation_meta']['duration_ms']);
            $this->assertLessThan(2000, $data['generation_meta']['duration_ms']);
        }

        // Only bakery should have bakery offerings; non-bakery businesses must NOT leak Kolhapuri pav / breads
        foreach (['architecture', 'manufacturing', 'restaurant', 'professional'] as $nonBakery) {
            $serialized = json_encode($generatedByKey[$nonBakery]['offerings']);
            $this->assertStringNotContainsString('Daily Fresh Breads', $serialized);
            $this->assertStringNotContainsString('Kolhapuri', $serialized);
            $this->assertStringNotContainsString('Maske Khari', $serialized);
        }

        $this->assertSame('industrial-precision', $generatedByKey['manufacturing']['blueprint']['recommended_theme']);
        $this->assertSame('elegant-premium', $generatedByKey['architecture']['blueprint']['recommended_theme']);
        $this->assertSame('bold-contemporary', $generatedByKey['restaurant']['blueprint']['recommended_theme']);
    }

    public function test_quality_evaluator_flags_duplicate_images_and_empty_sections(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Quality Audit Biz',
            'city' => 'Pune',
            'slug' => 'quality-audit-biz',
        ]);

        $validator = app(WebsiteValidationService::class);
        $report = $validator->evaluateQuality([
            'sections' => ['Hero', 'Story', 'Gallery', 'Contact'],
            'hidden' => [],
            'hero' => [
                'heading' => 'Quality Audit Biz',
                'cta_primary' => 'Contact Us',
                'image' => '/sites/quality-audit-biz/assets/10',
            ],
            'gallery' => [
                ['id' => 10, 'url' => '/sites/quality-audit-biz/assets/10', 'title' => 'Hero photo reused'],
            ],
            'about' => ['story_body' => ''],
            'blueprint' => ['cta_strategy' => ['primary_target' => '#contact']],
        ], $project);

        $this->assertSame('needs_attention', $report['status']);
        $this->assertContains('Story', $report['empty_sections']);
        $this->assertContains('/sites/quality-audit-biz/assets/10', $report['duplicate_image_urls']);
    }

    public function test_targeted_ai_section_regeneration_and_persistence_work_safely(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $owner->id,
            'name' => 'PulseGrid Studio',
            'city' => 'Austin',
            'category' => 'Design Studio',
            'phone' => '+1 512 555 0144',
            'description' => 'Spatial design and brand environments in Austin.',
            'slug' => 'pulsegrid-studio',
            'sections_data' => [
                'sections' => ['Hero', 'Story', 'Services', 'Contact'],
                'headline' => 'PulseGrid Studio',
                'subheadline' => 'Old subheadline',
                'cta' => 'Learn More',
                'offerings' => [['title' => 'Spatial Design', 'desc' => 'Interior architecture']],
            ],
        ]);

        // Cross-user access blocked
        $this->actingAs($intruder)
            ->postJson(route('projects.regenerate-section', $project), [
                'section_name' => 'Hero',
                'prompt' => 'Make hero premium',
            ])
            ->assertStatus(403);

        // Owner runs targeted regeneration with deterministic fallback (no live API key needed)
        $res = $this->actingAs($owner)
            ->postJson(route('projects.regenerate-section', $project), [
                'section_name' => 'Hero',
                'prompt' => 'Improve CTA button copy',
                'target_element' => 'cta',
                'current_sections_data' => $project->sections_data,
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['sections_data', 'qualityReport', 'suggestion']);

        $this->assertNotEquals('Learn More', $res->json('sections_data.hero.cta_primary'));

        // Save custom section_styles, pages, and theme via JSON updateSections
        $this->actingAs($owner)
            ->patchJson(route('projects.update-sections', $project), [
                'sections_data' => array_merge($res->json('sections_data'), [
                    'pages' => [
                        ['id' => 'home', 'title' => 'Home', 'slug' => '/', 'sections' => ['Hero', 'Story', 'Services', 'Contact']],
                    ],
                    'section_styles' => [
                        'Hero' => ['background' => 'alt', 'spacing' => 'spacious'],
                    ],
                ]),
                'theme' => 'editorial-botanical',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['qualityReport', 'theme_settings']);

        // Editor page loads all upgraded props cleanly
        $this->actingAs($owner)
            ->get(route('projects.editor', $project))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Projects/Editor')
                ->where('project.theme_settings.theme', 'editorial-botanical')
                ->has('qualityReport')
                ->has('assetInventory')
            );
    }
}
