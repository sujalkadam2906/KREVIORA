<?php

namespace Tests\Feature;

use App\Models\BusinessProject;
use App\Models\User;
use App\Services\DesignBlueprintSchema;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PublicSiteBlueprintRenderingTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_site_route_delivers_all_blueprint_variants_and_theme_settings(): void
    {
        $user = User::factory()->create();

        $variants = [
            ['hero' => 'showcase-frame', 'offerings' => 'menu-grid', 'story' => 'founder-split', 'gallery' => 'bento-masonry', 'theme' => 'warm-classic'],
            ['hero' => 'full-bleed-overlay', 'offerings' => 'editorial-cards', 'story' => 'editorial-pullquote', 'gallery' => 'bento-masonry', 'theme' => 'elegant-premium'],
            ['hero' => 'centered-typographic', 'offerings' => 'capability-rows', 'story' => 'timeline-stats', 'gallery' => 'clean-grid', 'theme' => 'tech-clean'],
            ['hero' => 'minimal-b2b', 'offerings' => 'spec-table', 'story' => 'timeline-stats', 'gallery' => 'filmstrip', 'theme' => 'industrial-precision'],
            ['hero' => 'split-editorial', 'offerings' => 'editorial-cards', 'story' => 'founder-split', 'gallery' => 'clean-grid', 'theme' => 'modern-minimal'],
        ];

        foreach ($variants as $idx => $v) {
            $project = BusinessProject::create([
                'user_id' => $user->id,
                'name' => "Variant Business {$idx}",
                'city' => 'Melbourne',
                'category' => 'General',
                'slug' => "variant-biz-{$idx}",
                'status' => 'published',
                'is_published' => true,
                'theme_settings' => [
                    'theme' => $v['theme'],
                    'color' => '#0F172A',
                    'font' => 'Inter',
                    'spacing' => 48,
                ],
                'sections_data' => [
                    'sections' => ['Hero', 'Offerings', 'Story', 'Gallery', 'Contact'],
                    'blueprint' => [
                        'concept' => "Concept {$idx}",
                        'layout_style' => "style-{$idx}",
                        'recommended_theme' => $v['theme'],
                        'hero_variant' => $v['hero'],
                        'offerings_variant' => $v['offerings'],
                        'story_variant' => $v['story'],
                        'gallery_variant' => $v['gallery'],
                        'cta_strategy' => [
                            'primary_label' => 'Get Started',
                            'primary_target' => '#contact',
                            'style' => 'solid',
                        ],
                        'section_order' => ['Hero', 'Offerings', 'Story', 'Gallery', 'Contact'],
                    ],
                    'hero' => ['heading' => "Variant Business {$idx}", 'subheading' => 'Grounded copy.'],
                    'offerings' => [['title' => 'Item 1', 'desc' => 'Verified item.']],
                    'about' => ['heading' => 'Story', 'story_body' => 'Grounded story.'],
                ],
            ]);

            $this->get(route('sites.show', $project->slug))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Sites/Public')
                    ->where('project.theme_settings.theme', $v['theme'])
                    ->where('project.sections_data.blueprint.hero_variant', $v['hero'])
                    ->where('project.sections_data.blueprint.offerings_variant', $v['offerings'])
                    ->where('project.sections_data.blueprint.story_variant', $v['story'])
                    ->where('project.sections_data.blueprint.gallery_variant', $v['gallery'])
                );
        }
    }

    public function test_legacy_published_site_without_blueprint_renders_cleanly(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Legacy Published Site',
            'city' => 'Pune',
            'category' => 'Bakery',
            'slug' => 'legacy-published-site',
            'status' => 'published',
            'is_published' => true,
            'theme_settings' => [
                'theme' => 'warm-classic',
                'color' => '#B45309',
                'font' => 'Playfair Display',
                'spacing' => 48,
            ],
            'sections_data' => [
                'sections' => ['Hero', 'Story', 'Contact'],
                'headline' => 'Legacy Published Site',
                'subheadline' => 'Serving Pune since 1995.',
            ],
        ]);

        $this->get(route('sites.show', $project->slug))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Sites/Public')
                ->where('project.name', 'Legacy Published Site')
                ->where('project.theme_settings.theme', 'warm-classic')
            );
    }

    public function test_editor_loads_blueprint_and_preserves_owner_theme_settings(): void
    {
        $user = User::factory()->create();
        $project = BusinessProject::create([
            'user_id' => $user->id,
            'name' => 'Editor Blueprint Project',
            'city' => 'Sydney',
            'category' => 'Interior Design',
            'slug' => 'editor-blueprint-project',
            'status' => 'ready_to_edit',
            'theme_settings' => [
                'theme' => 'bold-contemporary',
                'color' => '#E2B357',
                'font' => 'Cinzel',
                'spacing' => 48,
                'user_customized' => true,
            ],
            'sections_data' => [
                'sections' => ['Hero', 'Services', 'Story', 'Contact'],
                'blueprint' => DesignBlueprintSchema::defaultBlueprint('service', ['Hero', 'Services', 'Story', 'Contact']),
            ],
        ]);

        $this->actingAs($user)
            ->get(route('projects.editor', $project->id))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Projects/Editor')
                ->where('project.theme_settings.theme', 'bold-contemporary')
                ->where('project.theme_settings.user_customized', true)
                ->has('project.sections_data.blueprint')
            );
    }
}
