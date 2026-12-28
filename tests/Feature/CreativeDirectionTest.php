<?php

namespace Tests\Feature;

use App\Models\BusinessProject;
use App\Models\User;
use App\Services\DesignBlueprintSchema;
use App\Services\GeminiService;
use App\Services\WebsiteGenerationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CreativeDirectionTest extends TestCase
{
    use RefreshDatabase;

    public function test_five_distinct_business_types_produce_distinct_creative_blueprints(): void
    {
        $gemini = $this->createMock(GeminiService::class);
        $gemini->method('isConfigured')->willReturn(false);

        $user = User::factory()->create();
        $service = new WebsiteGenerationService($gemini);

        $businesses = [
            'bakery' => [
                'name' => 'Hearthstone Artisan Bakery',
                'city' => 'Melbourne',
                'category' => 'Artisan Bakery & Patisserie',
                'description' => 'Small-batch sourdough, laminated pastries, and seasonal celebration cakes.',
            ],
            'interior' => [
                'name' => 'Atelier Mercer Interiors',
                'city' => 'Sydney',
                'category' => 'Luxury Interior Design Studio',
                'description' => 'Bespoke residential and boutique hospitality interior architecture.',
            ],
            'restaurant' => [
                'name' => 'Osteria Verde',
                'city' => 'Austin',
                'category' => 'Fine Dining Restaurant',
                'description' => 'Seasonal tasting menu and wood-fired regional cuisine.',
            ],
            'industrial' => [
                'name' => 'Apex Precision Manufacturing',
                'city' => 'Detroit',
                'category' => 'Industrial CNC Manufacturing',
                'description' => 'High-tolerance CNC machining, metal fabrication, and OEM industrial parts.',
            ],
            'tech' => [
                'name' => 'PulseGrid Cloud',
                'city' => 'San Francisco',
                'category' => 'B2B SaaS Software Startup',
                'description' => 'Real-time cloud observability and developer analytics platform.',
            ],
        ];

        $blueprints = [];
        foreach ($businesses as $key => $attrs) {
            $project = BusinessProject::create(array_merge($attrs, [
                'user_id' => $user->id,
                'slug' => 'test-' . $key,
            ]));

            $generated = $service->generateWebsite($project);
            $this->assertArrayHasKey('blueprint', $generated);
            $this->assertArrayHasKey('business_profile', $generated);

            $bp = $generated['blueprint'];
            $this->assertContains($bp['recommended_theme'], DesignBlueprintSchema::THEMES);
            $this->assertContains($bp['hero_variant'], DesignBlueprintSchema::HERO_VARIANTS);
            $blueprints[$key] = $bp;
        }

        // Assert distinct themes across the 5 businesses
        $themes = array_unique(array_map(fn ($b) => $b['recommended_theme'], $blueprints));
        $this->assertGreaterThanOrEqual(4, count($themes));

        // Assert domain-aligned creative decisions
        $this->assertSame('warm-classic', $blueprints['bakery']['recommended_theme']);
        $this->assertSame('menu-grid', $blueprints['bakery']['offerings_variant']);

        $this->assertSame('elegant-premium', $blueprints['interior']['recommended_theme']);
        $this->assertSame('Book a Consultation', $blueprints['interior']['cta_strategy']['primary_label']);

        $this->assertSame('bold-contemporary', $blueprints['restaurant']['recommended_theme']);
        $this->assertSame('Reserve a Table', $blueprints['restaurant']['cta_strategy']['primary_label']);

        $this->assertSame('industrial-precision', $blueprints['industrial']['recommended_theme']);
        $this->assertSame('minimal-b2b', $blueprints['industrial']['hero_variant']);
        $this->assertSame('spec-table', $blueprints['industrial']['offerings_variant']);

        $this->assertSame('tech-clean', $blueprints['tech']['recommended_theme']);
        $this->assertSame('capability-rows', $blueprints['tech']['offerings_variant']);
    }

    public function test_mocked_ai_creative_direction_is_validated_and_applied(): void
    {
        $gemini = $this->createMock(GeminiService::class);
        $gemini->method('isConfigured')->willReturn(true);
        $gemini->method('generateStructuredContent')->willReturnOnConsecutiveCalls(
            [
                'headline' => 'Sora Botanicals',
                'subheadline' => 'Small-batch botanical skincare crafted in Portland.',
                'hero_badge' => 'Botanical Skincare in Portland',
                'cta' => 'Explore Formulations',
                'story_title' => 'Our Botanical Craft',
                'story_body' => 'Crafted with pure botanical extracts in Portland.',
            ],
            [
                'concept' => 'Botanical Apothecary Editorial Showcase',
                'layout_style' => 'organic-editorial',
                'recommended_theme' => 'editorial-botanical',
                'hero_variant' => 'centered-typographic',
                'offerings_variant' => 'editorial-cards',
                'story_variant' => 'editorial-pullquote',
                'gallery_variant' => 'bento-masonry',
                'cta_strategy' => [
                    'primary_label' => 'Explore Formulations',
                    'primary_target' => '#products',
                    'style' => 'pill',
                ],
                'section_order' => ['Hero', 'Services', 'Story', 'Contact'],
            ]
        );

        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Sora Botanicals',
            'city' => 'Portland',
            'category' => 'Botanical Skincare',
            'description' => 'Small-batch botanical skincare.',
            'slug' => 'sora-botanicals',
        ]);

        $service = new WebsiteGenerationService($gemini);
        $generated = $service->generateWebsite($project);

        $this->assertSame('editorial-botanical', $generated['blueprint']['recommended_theme']);
        $this->assertSame('centered-typographic', $generated['blueprint']['hero_variant']);
        $this->assertSame('Explore Formulations', $generated['blueprint']['cta_strategy']['primary_label']);
    }

    public function test_invalid_ai_response_falls_back_safely_without_breaking_generation(): void
    {
        $gemini = $this->createMock(GeminiService::class);
        $gemini->method('isConfigured')->willReturn(true);
        $gemini->method('generateStructuredContent')->willReturn([
            'unexpected' => 'garbage',
            'recommended_theme' => 'nonexistent-theme',
        ]);

        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Minimal Info Co',
            'city' => '',
            'category' => 'Industrial Engineering',
            'slug' => 'minimal-info-co',
        ]);

        $service = new WebsiteGenerationService($gemini);
        $generated = $service->generateWebsite($project);

        $this->assertArrayHasKey('blueprint', $generated);
        $this->assertContains($generated['blueprint']['recommended_theme'], DesignBlueprintSchema::THEMES);
        $this->assertContains('Hero', $generated['sections']);
    }

    public function test_owner_customized_theme_is_preserved_across_regeneration(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Apex Manufacturing',
            'city' => 'Detroit',
            'category' => 'Industrial CNC Manufacturing',
            'slug' => 'apex-mfg-owner-custom',
            'theme_settings' => [
                'theme' => 'elegant-premium',
                'color' => '#8B6F47',
                'font' => 'DM Serif Display',
                'spacing' => 48,
            ],
        ]);

        // Owner explicitly customizes theme via Editor endpoint
        $this->actingAs($user)
            ->patchJson(route('projects.update-sections', $project->id), [
                'theme_settings' => [
                    'theme' => 'bold-contemporary',
                    'color' => '#E2B357',
                    'font' => 'Cinzel',
                    'spacing' => 48,
                ],
            ])
            ->assertOk();

        $project->refresh();
        $this->assertTrue((bool) ($project->theme_settings['user_customized'] ?? false));

        // Regenerate website: blueprint may recommend industrial-precision, but owner's bold-contemporary MUST be preserved
        $this->actingAs($user)
            ->post(route('projects.generate-site', $project->id))
            ->assertRedirect(route('projects.editor', $project->id));

        $project->refresh();
        $this->assertSame('bold-contemporary', $project->theme_settings['theme']);
        $this->assertSame('#E2B357', $project->theme_settings['color']);
        $this->assertTrue((bool) $project->theme_settings['user_customized']);
    }

    public function test_non_customized_project_receives_ai_recommended_theme_on_generation(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'PulseGrid Cloud',
            'city' => 'San Francisco',
            'category' => 'B2B SaaS Software Startup',
            'slug' => 'pulsegrid-auto-theme',
            'theme_settings' => [
                'theme' => 'elegant-premium',
                'color' => '#C5A880',
                'font' => 'Playfair Display',
                'spacing' => 48,
            ],
        ]);

        $this->actingAs($user)
            ->post(route('projects.generate-site', $project->id))
            ->assertRedirect(route('projects.editor', $project->id));

        $project->refresh();
        $this->assertSame('tech-clean', $project->theme_settings['theme']);
        $this->assertFalse((bool) ($project->theme_settings['user_customized'] ?? false));
    }
}
