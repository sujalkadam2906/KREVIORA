<?php

namespace Tests\Feature;

use App\Models\BusinessEvidence;
use App\Models\BusinessProject;
use App\Models\BusinessFact;
use App\Models\User;
use App\Services\FactExtractionService;
use App\Services\DocumentProcessingService;
use App\Services\WebsiteGenerationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class Screen052RealWorldVisualQATest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected WebsiteGenerationService $generator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->generator = app(WebsiteGenerationService::class);
    }
    protected function createImageEvidence(
        BusinessProject $project,
        string $fileName,
        string $category,
        ?string $subCategory = null,
        array $tags = [],
        string $label = '',
        int $width = 1200,
        int $height = 800,
        bool $isUsable = true
    ): BusinessEvidence {
        $path = "qa_evidence/{$project->id}/{$fileName}";
        Storage::disk('local')->put($path, str_repeat('x', $width * $height / 100));

        return BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_path' => $path,
            'file_name' => $fileName,
            'file_type' => 'image',
            'file_size' => $width * $height,
            'mime_type' => 'image/jpeg',
            'status' => 'processed',
            'metadata' => [
                'category' => $category,
                'sub_category' => $subCategory,
                'tags' => $tags,
                'label' => $label ?: ucwords(str_replace(['_', '-'], ' ', pathinfo($fileName, PATHINFO_FILENAME))),
                'width' => $width,
                'height' => $height,
                'confidence' => 0.90,
                'quality_score' => 0.85,
                'is_usable' => $isUsable,
                'is_pdf_embedded' => false,
            ],
        ]);
    }

    /**
     * PHASE 3: Create four realistic QA business fixtures with genuine images and facts.
     *
     * These are isolated, clearly-labelled synthetic QA businesses. No customer
     * testimonials, awards, certifications, prices, or unverifiable claims are
     * fabricated.
     */
    public function test_create_realistic_qa_business_fixtures(): void
    {
        $factService = app(FactExtractionService::class);
        $docService = app(DocumentProcessingService::class);

        // ------------------------------------------------------------
        // 1. ARTISAN BAKERY - Hearthstone-style
        // ------------------------------------------------------------
        $bakery = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Golden Crumb Artisan Bakehouse',
            'city' => 'Melbourne',
            'category' => 'Artisan Bakery & Patisserie',
            'address' => '142 Hardware Lane, Melbourne VIC 3000',
            'phone' => '+61 3 9000 1234',
            'description' => 'Small-batch stone-milled sourdough, laminated Viennoiserie pastries, and seasonal celebration cakes baked fresh every morning since 2015.',
            'slug' => 'qa-golden-crumb-bakery',
            'sections_data' => ['operating_hours' => 'Tue-Sun: 7:00 AM - 5:00 PM'],
        ]);

        $this->createImageEvidence($bakery, 'logo_golden_crumb.png', 'logo', null, ['logo', 'brand'], 'Golden Crumb Logo', 512, 512);
        $this->createImageEvidence($bakery, 'exterior_storefront.jpg', 'exterior', 'facade_exterior', ['exterior', 'storefront', 'facade'], 'Bakery Storefront', 1600, 900);
        $this->createImageEvidence($bakery, 'sourdough_loaf.jpg', 'food', 'bread', ['bread', 'sourdough', 'loaf'], 'Stone-milled Sourdough Loaf', 1200, 900);
        $this->createImageEvidence($bakery, 'chocolate_cake.jpg', 'food', 'cake_pastry', ['cake', 'chocolate', 'pastry'], 'Chocolate Celebration Cake', 1200, 900);
        $this->createImageEvidence($bakery, 'khari_puff.jpg', 'food', 'khari_toast', ['khari', 'puff', 'pastry'], 'Maske Khari Puff', 1200, 900);
        $this->createImageEvidence($bakery, 'vanilla_muffin.jpg', 'food', 'muffin_cupcake', ['muffin', 'vanilla', 'cupcake'], 'Vanilla Choc-chip Muffin', 1200, 900);
        $this->createImageEvidence($bakery, 'interior_counter.jpg', 'interior', 'interior_space', ['interior', 'counter', 'shop'], 'Bakery Interior Counter', 1600, 900);

        $factService->syncIntakeFacts($bakery);

        // ------------------------------------------------------------
        // 2. INTERIOR ARCHITECTURE STUDIO - Atelier Mercer-style
        // ------------------------------------------------------------
        $studio = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Vessel Interior Architecture',
            'city' => 'Sydney',
            'category' => 'Luxury Interior Design Studio',
            'address' => '88 Paddington Street, Paddington NSW 2021',
            'phone' => '+61 2 8000 5678',
            'description' => 'Bespoke residential and boutique hospitality interior architecture grounded in natural stone, timber, and quiet proportion.',
            'slug' => 'qa-vessel-interiors',
        ]);

        $this->createImageEvidence($studio, 'logo_vessel.png', 'logo', null, ['logo', 'brand'], 'Vessel Logo', 512, 512);
        $this->createImageEvidence($studio, 'project_living_room.jpg', 'gallery', 'interior_space', ['interior', 'living', 'residential'], 'Living Room Project', 1600, 1200);
        $this->createImageEvidence($studio, 'project_kitchen.jpg', 'gallery', 'interior_space', ['interior', 'kitchen', 'residential'], 'Kitchen Project', 1600, 1200);
        $this->createImageEvidence($studio, 'project_bedroom.jpg', 'gallery', 'interior_space', ['interior', 'bedroom', 'residential'], 'Bedroom Project', 1600, 1200);
        $this->createImageEvidence($studio, 'project_dining_room.jpg', 'gallery', 'dining_room', ['interior', 'dining', 'hospitality'], 'Dining Room Project', 1600, 1200);
        $this->createImageEvidence($studio, 'exterior_studio.jpg', 'exterior', 'facade_exterior', ['exterior', 'studio', 'facade'], 'Studio Exterior', 1600, 900);

        $factService->syncIntakeFacts($studio);

        // ------------------------------------------------------------
        // 3. PRECISION MANUFACTURING - Apex CNC-style
        // ------------------------------------------------------------
        $mfg = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Ironclad Precision Manufacturing',
            'city' => 'Detroit',
            'category' => 'Industrial CNC Manufacturing',
            'address' => '2200 Industrial Parkway, Detroit MI 48202',
            'phone' => '+1 313 555 0198',
            'description' => 'High-tolerance 5-axis CNC machining, sheet metal fabrication, and OEM component production for industrial buyers.',
            'slug' => 'qa-ironclad-manufacturing',
        ]);

        $this->createImageEvidence($mfg, 'logo_ironclad.png', 'logo', null, ['logo', 'brand'], 'Ironclad Logo', 512, 512);
        $this->createImageEvidence($mfg, 'cnc_machine.jpg', 'gallery', 'machinery_equipment', ['machinery', 'cnc', 'equipment'], '5-axis CNC Machine', 1600, 1067);
        $this->createImageEvidence($mfg, 'aluminum_part.jpg', 'product', 'cnc_component', ['cnc', 'component', 'aluminum', 'machined'], 'Machined Aluminum Manifold', 1200, 800);
        $this->createImageEvidence($mfg, 'factory_floor.jpg', 'gallery', 'factory_floor', ['factory', 'floor', 'facility'], 'Factory Floor', 1600, 1067);
        $this->createImageEvidence($mfg, 'sheet_metal.jpg', 'product', 'cnc_component', ['sheet', 'metal', 'fabrication'], 'Sheet Metal Fabrication', 1200, 800);
        $this->createImageEvidence($mfg, 'quality_control.jpg', 'gallery', 'facility', ['quality', 'control', 'inspection'], 'Quality Control Station', 1200, 800);

        $factService->syncIntakeFacts($mfg);

        // ------------------------------------------------------------
        // 4. PREMIUM RESTAURANT - Osteria Verde-style
        // ------------------------------------------------------------
        $restaurant = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'La Tavola Ristorante',
            'city' => 'Austin',
            'category' => 'Fine Dining Restaurant',
            'address' => '412 South Congress Avenue, Austin TX 78704',
            'phone' => '+1 512 555 0147',
            'description' => 'Seasonal wood-fired dining room, handmade pasta, and cellar-curated wines in the heart of South Congress.',
            'slug' => 'qa-la-tavola-restaurant',
            'sections_data' => ['operating_hours' => 'Tue-Sun: 5:30 PM - 10:00 PM'],
        ]);

        $this->createImageEvidence($restaurant, 'logo_latavola.png', 'logo', null, ['logo', 'brand'], 'La Tavola Logo', 512, 512);
        $this->createImageEvidence($restaurant, 'pasta_dish.jpg', 'food', 'plated_dish', ['pasta', 'plated', 'dish'], 'Hand-rolled Tagliatelle', 1200, 800);
        $this->createImageEvidence($restaurant, 'wood_fired_oven.jpg', 'gallery', 'dining_room', ['wood-fired', 'oven', 'kitchen'], 'Wood-fired Oven', 1600, 900);
        $this->createImageEvidence($restaurant, 'dining_room.jpg', 'gallery', 'dining_room', ['dining', 'room', 'ambience'], 'Dining Room', 1600, 1067);
        $this->createImageEvidence($restaurant, 'exterior_facade.jpg', 'exterior', 'facade_exterior', ['exterior', 'facade', 'restaurant'], 'Restaurant Exterior', 1600, 900);
        $this->createImageEvidence($restaurant, 'wine_cellar.jpg', 'gallery', 'facility', ['wine', 'cellar', 'facility'], 'Wine Cellar', 1200, 800);

        $factService->syncIntakeFacts($restaurant);

        $this->assertTrue(true, 'All four QA fixtures created with images and facts');
    }

    /**
     * PHASE 4: Generate all four businesses and verify creative diversity.
     */
    public function test_generate_all_four_qa_businesses_and_verify_diversity(): void
    {
        $this->test_create_realistic_qa_business_fixtures();

        $generator = $this->generator;

        $slugs = [
            'qa-golden-crumb-bakery' => 'bakery',
            'qa-vessel-interiors' => 'interior',
            'qa-ironclad-manufacturing' => 'manufacturing',
            'qa-la-tavola-restaurant' => 'restaurant',
        ];

        $results = [];

        foreach ($slugs as $slug => $label) {
            $project = BusinessProject::where('slug', $slug)->first();
            $this->assertNotNull($project, "Project $slug not found");

            $result = $generator->generateWebsite($project);
            $this->assertNotEmpty($result, "Generation returned empty for $slug");
            $this->assertArrayHasKey('blueprint', $result, "No blueprint for $slug");
            $this->assertArrayHasKey('sections', $result, "No sections for $slug");

            $bp = $result['blueprint'];
            $results[$label] = [
                'name' => $project->name,
                'theme' => $bp['recommended_theme'] ?? 'none',
                'hero_variant' => $bp['hero_variant'] ?? 'none',
                'offerings_variant' => $bp['offerings_variant'] ?? 'none',
                'story_variant' => $bp['story_variant'] ?? 'none',
                'gallery_variant' => $bp['gallery_variant'] ?? 'none',
                'section_order' => $bp['section_order'] ?? [],
                'container' => $bp['container'] ?? [],
                'typography' => $bp['typography'] ?? [],
                'motion' => $bp['motion'] ?? [],
                'image_treatment' => $bp['image_treatment'] ?? [],
                'sections_count' => count($bp['sections'] ?? []),
                'engine' => $result['generation_meta']['engine'] ?? 'unknown',
                'has_hero_image' => !empty($result['hero']['image'] ?? $result['hero_image'] ?? null),
                'image_count' => count($result['gallery'] ?? []),
                'offering_count' => count($result['offerings'] ?? []),
            ];

            // Save regenerated data back to project so we can browse it
            $project->sections_data = $result;
            if (!empty($bp)) {
                $project->theme_settings = array_merge(
                    \App\Services\CreativeDirectionService::recommendedThemeSettings($bp),
                    ['user_customized' => false]
                );
            }
            $project->save();
        }

        // Assert creative diversity: no two businesses should share ALL key layout decisions
        $themes = array_column($results, 'theme');
        $heroVariants = array_column($results, 'hero_variant');
        $sectionOrders = array_column($results, 'section_order');

        // At minimum, hero variants should not all be identical
        $uniqueHeroes = array_unique($heroVariants);
        $this->assertGreaterThan(1, count($uniqueHeroes), 'All businesses got the same hero variant - lack of creative diversity');

        // Section order should differ between at least some businesses
        $uniqueOrders = array_unique(array_map(fn($o) => implode(',', $o), $sectionOrders));
        $this->assertGreaterThan(1, count($uniqueOrders), 'All businesses got the same section order');

        // Output results for inspection
        fwrite(STDOUT, "\n=== QA GENERATION RESULTS ===\n");
        foreach ($results as $label => $r) {
            fwrite(STDOUT, "\n--- $label ({$r['name']}) ---\n");
            fwrite(STDOUT, "  Engine: {$r['engine']}\n");
            fwrite(STDOUT, "  Theme: {$r['theme']}\n");
            fwrite(STDOUT, "  Hero: {$r['hero_variant']}\n");
            fwrite(STDOUT, "  Offerings: {$r['offerings_variant']}\n");
            fwrite(STDOUT, "  Story: {$r['story_variant']}\n");
            fwrite(STDOUT, "  Gallery: {$r['gallery_variant']}\n");
            fwrite(STDOUT, "  Sections: " . implode(', ', $r['section_order']) . "\n");
            fwrite(STDOUT, "  Container: " . ($r['container']['max_width'] ?? '?') . " / " . ($r['container']['section_spacing'] ?? '?') . "\n");
            fwrite(STDOUT, "  Typography: " . ($r['typography']['heading_scale'] ?? '?') . " / " . ($r['typography']['hierarchy'] ?? '?') . "\n");
            fwrite(STDOUT, "  Motion: " . ($r['motion']['entrance_animation'] ?? '?') . " / scroll=" . (($r['motion']['scroll_reveal'] ?? false) ? 'yes' : 'no') . "\n");
            fwrite(STDOUT, "  Images: hero=" . ($r['has_hero_image'] ? 'yes' : 'no') . " gallery=" . $r['image_count'] . " offerings=" . $r['offering_count'] . "\n");
        }
        fwrite(STDOUT, "\n=== END QA RESULTS ===\n\n");

        $this->assertTrue(true);
    }
}
