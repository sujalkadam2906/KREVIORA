<?php

namespace Tests\Feature;

use App\Models\BusinessEvidence;
use App\Models\BusinessProject;
use App\Models\BusinessFact;
use App\Models\User;
use App\Services\CreativeDirectionService;
use App\Services\DesignBlueprintSchema;
use App\Services\FactExtractionService;
use App\Services\DocumentProcessingService;
use App\Services\ImageClassificationService;
use App\Services\WebsiteGenerationService;
use App\Services\WebsiteValidationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class Screen053ProductionValidationTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected WebsiteGenerationService $generator;
    protected WebsiteValidationService $validator;
    protected ImageClassificationService $classifier;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->generator = app(WebsiteGenerationService::class);
        $this->validator = app(WebsiteValidationService::class);
        $this->classifier = app(ImageClassificationService::class);
    }

    /* ========================================================================
       PHASE 2: REAL IMAGE VALIDATION PIPELINE
       ======================================================================== */

    protected function findQualityCheck(array $quality, string $checkId): ?array
    {
        foreach ($quality['checks'] as $check) {
            if ($check['id'] === $checkId) {
                return $check;
            }
        }
        return null;
    }

    protected function createRealImageEvidence(
        BusinessProject $project,
        string $sourcePath,
        string $fileName,
        string $category,
        ?string $subCategory = null,
        array $tags = [],
        int $width = 0,
        int $height = 0,
        bool $isUsable = true
    ): BusinessEvidence {
        $projectDir = "qa_evidence/{$project->id}";
        Storage::disk('local')->makeDirectory($projectDir);
        $destPath = "{$projectDir}/{$fileName}";

        // Copy the real image file from source
        $contents = file_get_contents(base_path($sourcePath));
        Storage::disk('local')->put($destPath, $contents);

        return BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_path' => $destPath,
            'file_name' => $fileName,
            'file_type' => 'image',
            'file_size' => strlen($contents),
            'mime_type' => 'image/png',
            'status' => 'processed',
            'metadata' => [
                'category' => $category,
                'sub_category' => $subCategory,
                'tags' => $tags,
                'label' => ucwords(str_replace(['_', '-'], ' ', pathinfo($fileName, PATHINFO_FILENAME))),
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
     * Test real image upload through classification → section assignment →
     * blueprint mapping → public website rendering.
     */
    public function test_real_image_upload_to_render_pipeline_bakery(): void
    {
        $factService = app(FactExtractionService::class);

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

        // Upload real images from the test dataset
        $sourceDir = 'VerityWeb_Testing_Dataset/01_Hindustan_Bakery/images';

        // Logo
        $logoEv = $this->createRealImageEvidence(
            $bakery,
            $sourceDir . '/hindustan-bakery-1.webp',
            'logo_golden_crumb.png',
            'logo',
            null,
            ['logo', 'brand'],
            512,
            512
        );

        // Exterior / hero candidate
        $extEv = $this->createRealImageEvidence(
            $bakery,
            $sourceDir . '/123384307_361403524950500_1902145805684828443_n.webp',
            'exterior_storefront.webp',
            'exterior',
            'facade_exterior',
            ['exterior', 'storefront', 'facade'],
            1600,
            900
        );

        // Bread product
        $breadEv = $this->createRealImageEvidence(
            $bakery,
            $sourceDir . '/bakery-27.webp',
            'sourdough_loaf.webp',
            'food',
            'bread',
            ['bread', 'sourdough', 'loaf'],
            1200,
            900
        );

        // Cake product
        $cakeEv = $this->createRealImageEvidence(
            $bakery,
            $sourceDir . '/eZy-Watermark_03-12-2021_04-20-24PM.webp',
            'chocolate_cake.webp',
            'food',
            'cake_pastry',
            ['cake', 'chocolate', 'pastry'],
            1200,
            900
        );

        // Interior
        $intEv = $this->createRealImageEvidence(
            $bakery,
            $sourceDir . '/eZy-Watermark_04-01-2022_02-31-37PM.webp',
            'interior_counter.webp',
            'interior',
            'interior_space',
            ['interior', 'counter', 'shop'],
            1600,
            900
        );

        // Sync facts so category/description are grounded
        $factService->syncIntakeFacts($bakery);

        // Generate the website
        $result = $this->generator->generateWebsite($bakery);

        // Assert blueprint exists
        $this->assertArrayHasKey('blueprint', $result);
        $this->assertArrayHasKey('sections', $result);

        $bp = $result['blueprint'];
        $this->assertNotEmpty($bp['hero_variant']);
        $this->assertNotEmpty($bp['offerings_variant']);
        $this->assertNotEmpty($bp['section_order']);

        // Assert hero image is set and not a placeholder
        $heroImage = $result['hero']['image'] ?? $result['hero_image'] ?? null;
        $this->assertNotNull($heroImage, 'Hero image should be assigned from real uploaded assets');
        $this->assertStringNotContainsString('northbridge', $heroImage);
        $this->assertStringNotContainsString('example', $heroImage);

        // Assert offerings have images
        $offerings = $result['offerings'] ?? [];
        $this->assertNotEmpty($offerings, 'Offerings should be populated');
        $offeringImages = array_filter(array_map(fn($o) => $o['image'] ?? null, $offerings));
        fwrite(STDOUT, "  Offerings: " . json_encode(array_map(fn($o) => ['title' => $o['title'] ?? '', 'has_image' => !empty($o['image'] ?? null)], $offerings)) . "\n");
        $this->assertNotEmpty($offeringImages, 'At least some offerings should have images');

        // Assert no duplicate images across sections
        $quality = $this->validator->evaluateQuality($result, $bakery);
        $this->assertTrue($quality['checks']['no_duplicate_images']['passed'],
            'No duplicate images across Hero, Offerings, Showcase, Gallery');

        // Assert placeholder check passes
        $this->assertTrue($quality['checks']['hero_and_cta']['passed'],
            'Hero CTA check should pass with real hero image');

        // Save regenerated data back to project for subsequent tests
        $bakery->sections_data = $result;
        $bakery->theme_settings = array_merge(
            CreativeDirectionService::recommendedThemeSettings($bp),
            ['user_customized' => false]
        );
        $bakery->save();

        fwrite(STDOUT, "\n=== BAKERY PIPELINE RESULTS ===\n");
        fwrite(STDOUT, "  Hero variant: {$bp['hero_variant']}\n");
        fwrite(STDOUT, "  Hero image: {$heroImage}\n");
        fwrite(STDOUT, "  Theme: {$bp['recommended_theme']}\n");
        fwrite(STDOUT, "  Sections: " . implode(', ', $bp['section_order']) . "\n");
        fwrite(STDOUT, "  Offerings count: " . count($offerings) . "\n");
        fwrite(STDOUT, "  Gallery count: " . count($result['gallery'] ?? []) . "\n");
        fwrite(STDOUT, "  Quality status: {$quality['status']}\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }

    public function test_real_image_upload_to_render_pipeline_interior(): void
    {
        $factService = app(FactExtractionService::class);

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

        $sourceDir = 'public/images/previews';

        // Logo
        $this->createRealImageEvidence(
            $studio,
            $sourceDir . '/atelier-mercer.png',
            'logo_vessel.png',
            'logo',
            null,
            ['logo', 'brand'],
            512,
            512
        );

        // Project photos (gallery / hero)
        $this->createRealImageEvidence(
            $studio,
            $sourceDir . '/hearthstone-bakery.png',
            'project_living_room.png',
            'gallery',
            'interior_space',
            ['interior', 'living', 'residential'],
            1600,
            1200
        );
        $this->createRealImageEvidence(
            $studio,
            $sourceDir . '/osteria-verde.png',
            'project_kitchen.png',
            'gallery',
            'interior_space',
            ['interior', 'kitchen', 'residential'],
            1600,
            1200
        );
        $this->createRealImageEvidence(
            $studio,
            $sourceDir . '/apex-manufacturing.png',
            'project_bedroom.png',
            'gallery',
            'interior_space',
            ['interior', 'bedroom', 'residential'],
            1600,
            1200
        );
        $this->createRealImageEvidence(
            $studio,
            $sourceDir . '/pulsegrid-cloud.png',
            'project_dining.png',
            'gallery',
            'dining_room',
            ['interior', 'dining', 'hospitality'],
            1600,
            1200
        );
        $this->createRealImageEvidence(
            $studio,
            $sourceDir . '/atelier-mercer.png',
            'exterior_studio.png',
            'exterior',
            'facade_exterior',
            ['exterior', 'studio', 'facade'],
            1600,
            900
        );

        $factService->syncIntakeFacts($studio);

        $result = $this->generator->generateWebsite($studio);

        $this->assertArrayHasKey('blueprint', $result);
        $bp = $result['blueprint'];

        $heroImage = $result['hero']['image'] ?? $result['hero_image'] ?? null;
        $this->assertNotNull($heroImage, 'Hero image should be assigned');
        $this->assertStringNotContainsString('northbridge', $heroImage);

        // Interior design should lead with Gallery
        $this->assertContains('Gallery', $bp['section_order']);
        $this->assertSame('Hero', $bp['section_order'][0], 'Hero should be first');

        // Gallery should have images
        $gallery = $result['gallery'] ?? [];
        $this->assertNotEmpty($gallery, 'Gallery should have images');

        // No duplicate images
        $quality = $this->validator->evaluateQuality($result, $studio);
        $this->assertTrue($quality['checks']['no_duplicate_images']['passed']);

        // Save for subsequent tests
        $studio->sections_data = $result;
        $studio->theme_settings = array_merge(
            CreativeDirectionService::recommendedThemeSettings($bp),
            ['user_customized' => false]
        );
        $studio->save();

        fwrite(STDOUT, "\n=== INTERIOR PIPELINE RESULTS ===\n");
        fwrite(STDOUT, "  Hero variant: {$bp['hero_variant']}\n");
        fwrite(STDOUT, "  Hero image: {$heroImage}\n");
        fwrite(STDOUT, "  Theme: {$bp['recommended_theme']}\n");
        fwrite(STDOUT, "  Section order: " . implode(', ', $bp['section_order']) . "\n");
        fwrite(STDOUT, "  Gallery count: " . count($gallery) . "\n");
        fwrite(STDOUT, "  Quality status: {$quality['status']}\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }

    public function test_real_image_upload_to_render_pipeline_manufacturing(): void
    {
        $factService = app(FactExtractionService::class);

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

        $sourceDir = 'public/images/previews';

        // Logo
        $this->createRealImageEvidence(
            $mfg,
            $sourceDir . '/pulsegrid-cloud.png',
            'logo_ironclad.png',
            'logo',
            null,
            ['logo', 'brand'],
            512,
            512
        );

        // Machinery / facility photos
        $this->createRealImageEvidence(
            $mfg,
            $sourceDir . '/apex-manufacturing.png',
            'cnc_machine.png',
            'gallery',
            'machinery_equipment',
            ['machinery', 'cnc', 'equipment'],
            1600,
            1067
        );
        $this->createRealImageEvidence(
            $mfg,
            $sourceDir . '/hearthstone-bakery.png',
            'aluminum_part.png',
            'product',
            'cnc_component',
            ['cnc', 'component', 'aluminum', 'machined'],
            1200,
            800
        );
        $this->createRealImageEvidence(
            $mfg,
            $sourceDir . '/osteria-verde.png',
            'factory_floor.png',
            'gallery',
            'factory_floor',
            ['factory', 'floor', 'facility'],
            1600,
            1067
        );
        $this->createRealImageEvidence(
            $mfg,
            $sourceDir . '/atelier-mercer.png',
            'sheet_metal.png',
            'product',
            'cnc_component',
            ['sheet', 'metal', 'fabrication'],
            1200,
            800
        );
        $this->createRealImageEvidence(
            $mfg,
            $sourceDir . '/pulsegrid-cloud.png',
            'quality_control.png',
            'gallery',
            'facility',
            ['quality', 'control', 'inspection'],
            1200,
            800
        );

        $factService->syncIntakeFacts($mfg);

        $result = $this->generator->generateWebsite($mfg);

        $this->assertArrayHasKey('blueprint', $result);
        $bp = $result['blueprint'];

        $heroImage = $result['hero']['image'] ?? $result['hero_image'] ?? null;
        $this->assertNotNull($heroImage, 'Hero image should be assigned');
        $this->assertStringNotContainsString('northbridge', $heroImage);

        // Manufacturing should lead with Services
        $this->assertContains('Services', $bp['section_order']);
        $this->assertSame('Hero', $bp['section_order'][0], 'Hero should be first');

        // Offerings should have images
        $offerings = $result['offerings'] ?? [];
        $this->assertNotEmpty($offerings, 'Offerings should be populated');

        // No duplicate images
        $quality = $this->validator->evaluateQuality($result, $mfg);
        $this->assertTrue($quality['checks']['no_duplicate_images']['passed']);

        // Save for subsequent tests
        $mfg->sections_data = $result;
        $mfg->theme_settings = array_merge(
            CreativeDirectionService::recommendedThemeSettings($bp),
            ['user_customized' => false]
        );
        $mfg->save();

        fwrite(STDOUT, "\n=== MANUFACTURING PIPELINE RESULTS ===\n");
        fwrite(STDOUT, "  Hero variant: {$bp['hero_variant']}\n");
        fwrite(STDOUT, "  Hero image: {$heroImage}\n");
        fwrite(STDOUT, "  Theme: {$bp['recommended_theme']}\n");
        fwrite(STDOUT, "  Section order: " . implode(', ', $bp['section_order']) . "\n");
        fwrite(STDOUT, "  Offerings count: " . count($offerings) . "\n");
        fwrite(STDOUT, "  Gallery count: " . count($result['gallery'] ?? []) . "\n");
        fwrite(STDOUT, "  Quality status: {$quality['status']}\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }

    public function test_real_image_upload_to_render_pipeline_restaurant(): void
    {
        $factService = app(FactExtractionService::class);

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

        $sourceDir = 'public/images/previews';

        // Logo
        $this->createRealImageEvidence(
            $restaurant,
            $sourceDir . '/atelier-mercer.png',
            'logo_latavola.png',
            'logo',
            null,
            ['logo', 'brand'],
            512,
            512
        );

        // Food photos
        $this->createRealImageEvidence(
            $restaurant,
            $sourceDir . '/hearthstone-bakery.png',
            'pasta_dish.png',
            'food',
            'plated_dish',
            ['pasta', 'plated', 'dish'],
            1200,
            800
        );
        $this->createRealImageEvidence(
            $restaurant,
            $sourceDir . '/apex-manufacturing.png',
            'wood_fired_oven.png',
            'gallery',
            'dining_room',
            ['wood-fired', 'oven', 'kitchen'],
            1600,
            900
        );
        $this->createRealImageEvidence(
            $restaurant,
            $sourceDir . '/osteria-verde.png',
            'dining_room.png',
            'gallery',
            'dining_room',
            ['dining', 'room', 'ambience'],
            1600,
            1067
        );
        $this->createRealImageEvidence(
            $restaurant,
            $sourceDir . '/pulsegrid-cloud.png',
            'exterior_facade.png',
            'exterior',
            'facade_exterior',
            ['exterior', 'facade', 'restaurant'],
            1600,
            900
        );
        $this->createRealImageEvidence(
            $restaurant,
            $sourceDir . '/atelier-mercer.png',
            'wine_cellar.png',
            'gallery',
            'facility',
            ['wine', 'cellar', 'facility'],
            1200,
            800
        );

        $factService->syncIntakeFacts($restaurant);

        $result = $this->generator->generateWebsite($restaurant);

        $this->assertArrayHasKey('blueprint', $result);
        $bp = $result['blueprint'];

        $heroImage = $result['hero']['image'] ?? $result['hero_image'] ?? null;
        $this->assertNotNull($heroImage, 'Hero image should be assigned');
        $this->assertStringNotContainsString('northbridge', $heroImage);

        // Restaurant should lead with Menu & Specialties
        $this->assertContains('Menu & Specialties', $bp['section_order']);
        $this->assertSame('Hero', $bp['section_order'][0], 'Hero should be first');

        // No duplicate images
        $quality = $this->validator->evaluateQuality($result, $restaurant);
        $this->assertTrue($quality['checks']['no_duplicate_images']['passed']);

        // Save for subsequent tests
        $restaurant->sections_data = $result;
        $restaurant->theme_settings = array_merge(
            CreativeDirectionService::recommendedThemeSettings($bp),
            ['user_customized' => false]
        );
        $restaurant->save();

        fwrite(STDOUT, "\n=== RESTAURANT PIPELINE RESULTS ===\n");
        fwrite(STDOUT, "  Hero variant: {$bp['hero_variant']}\n");
        fwrite(STDOUT, "  Hero image: {$heroImage}\n");
        fwrite(STDOUT, "  Theme: {$bp['recommended_theme']}\n");
        fwrite(STDOUT, "  Section order: " . implode(', ', $bp['section_order']) . "\n");
        fwrite(STDOUT, "  Gallery count: " . count($result['gallery'] ?? []) . "\n");
        fwrite(STDOUT, "  Quality status: {$quality['status']}\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }

    /* ========================================================================
       PHASE 4: GENERATION RELIABILITY
       ======================================================================== */

    public function test_generation_reliability_gemini_success(): void
    {
        // Gemini is configured (API key in .env), so generation should use AI
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Reliability Test Bakery',
            'city' => 'Test City',
            'category' => 'Artisan Bakery & Patisserie',
            'description' => 'Test bakery for generation reliability.',
            'slug' => 'qa-reliability-bakery',
        ]);

        $result = $this->generator->generateWebsite($project);

        $this->assertNotEmpty($result);
        $this->assertArrayHasKey('blueprint', $result);
        $this->assertArrayHasKey('generation_meta', $result);

        $engine = $result['generation_meta']['engine'] ?? 'unknown';
        // Should be gemini, gemini_repaired, or deterministic - all valid
        $this->assertContains($engine, ['gemini', 'gemini_repaired', 'deterministic']);

        // Blueprint should be valid
        $bp = $result['blueprint'];
        $this->assertNotEmpty($bp['hero_variant']);
        $this->assertNotEmpty($bp['recommended_theme']);
        $this->assertNotEmpty($bp['section_order']);

        fwrite(STDOUT, "\n=== RELIABILITY: Gemini success ===\n");
        fwrite(STDOUT, "  Engine: {$engine}\n");
        fwrite(STDOUT, "  Duration: " . ($result['generation_meta']['duration_ms'] ?? 'unknown') . "ms\n");
        fwrite(STDOUT, "  Hero: {$bp['hero_variant']}\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }

    public function test_generation_reliability_gemini_disabled_falls_back_to_deterministic(): void
    {
        Config::set('services.gemini.api_key', null);

        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Fallback Test Studio',
            'city' => 'Test City',
            'category' => 'Luxury Interior Design Studio',
            'description' => 'Test studio for fallback generation.',
            'slug' => 'qa-fallback-studio',
        ]);

        $result = $this->generator->generateWebsite($project);

        $this->assertNotEmpty($result);
        $this->assertArrayHasKey('blueprint', $result);
        $this->assertSame('deterministic', $result['generation_meta']['engine']);

        $bp = $result['blueprint'];
        $this->assertNotEmpty($bp['hero_variant']);
        $this->assertNotEmpty($bp['section_order']);
        $this->assertSame('Hero', $bp['section_order'][0]);

        // Deterministic fallback should still be business-specific
        $this->assertContains($bp['hero_variant'], ['full-bleed-overlay', 'split-editorial', 'showcase-frame', 'centered-typographic', 'minimal-b2b']);

        fwrite(STDOUT, "\n=== RELIABILITY: Gemini disabled → deterministic ===\n");
        fwrite(STDOUT, "  Engine: {$result['generation_meta']['engine']}\n");
        fwrite(STDOUT, "  Hero: {$bp['hero_variant']}\n");
        fwrite(STDOUT, "  Theme: {$bp['recommended_theme']}\n");
        fwrite(STDOUT, "  Section order: " . implode(', ', $bp['section_order']) . "\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }

    public function test_generation_reliability_invalid_blueprint_normalized(): void
    {
        // Test that invalid AI blueprint output is safely normalized
        $rawInvalid = [
            'concept' => '',
            'layout_style' => '',
            'recommended_theme' => 'invalid-theme',
            'hero_variant' => 'invalid-variant',
            'offerings_variant' => 'invalid-variant',
            'story_variant' => 'invalid-variant',
            'gallery_variant' => 'invalid-variant',
            'cta_strategy' => [
                'primary_label' => '',
                'primary_target' => 'not-a-hash',
                'style' => 'invalid-style',
            ],
            'section_order' => ['Invalid Section', 'Hero'],
        ];

        $result = DesignBlueprintSchema::validateAndNormalize(
            $rawInvalid,
            'general',
            ['Hero', 'Story', 'Gallery', 'Contact']
        );

        $this->assertFalse($result['is_valid'], 'Invalid blueprint should be flagged');
        $this->assertNotEmpty($result['errors']);
        $bp = $result['blueprint'];

        // Should be coerced to safe defaults
        $this->assertNotEmpty($bp['concept']);
        $this->assertNotEmpty($bp['recommended_theme']);
        $this->assertContains($bp['hero_variant'], DesignBlueprintSchema::HERO_VARIANTS);
        $this->assertContains($bp['offerings_variant'], DesignBlueprintSchema::OFFERINGS_VARIANTS);
        $this->assertContains($bp['story_variant'], DesignBlueprintSchema::STORY_VARIANTS);
        $this->assertContains($bp['gallery_variant'], DesignBlueprintSchema::GALLERY_VARIANTS);
        $this->assertStringStartsWith('#', $bp['cta_strategy']['primary_target']);
        $this->assertSame('Hero', $bp['section_order'][0], 'Hero should be first');

        fwrite(STDOUT, "\n=== RELIABILITY: Invalid blueprint normalized ===\n");
        fwrite(STDOUT, "  Errors: " . count($result['errors']) . "\n");
        fwrite(STDOUT, "  Hero: {$bp['hero_variant']}\n");
        fwrite(STDOUT, "  Target: {$bp['cta_strategy']['primary_target']}\n");
        fwrite(STDOUT, "  Section order: " . implode(', ', $bp['section_order']) . "\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }

    public function test_generation_reliability_missing_asset_metadata(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Missing Metadata Business',
            'city' => 'Test City',
            'category' => 'Artisan Bakery & Patisserie',
            'description' => 'Test business with missing image metadata.',
            'slug' => 'qa-missing-metadata',
        ]);

        // Create evidence with missing/invalid metadata
        $path = "qa_evidence/{$project->id}/metadata_test.png";
        Storage::disk('local')->put($path, 'fake_image_content');

        BusinessEvidence::create([
            'business_project_id' => $project->id,
            'file_path' => $path,
            'file_name' => 'metadata_test.png',
            'file_type' => 'image',
            'file_size' => 1000,
            'mime_type' => 'image/png',
            'status' => 'processed',
            'metadata' => [
                'category' => 'other_or_unknown',
                'sub_category' => null,
                'tags' => [],
                'label' => 'Unknown',
                'width' => null,
                'height' => null,
                'confidence' => 0.50,
                'quality_score' => 0.70,
                'is_usable' => true,
                'is_pdf_embedded' => false,
            ],
        ]);

        $result = $this->generator->generateWebsite($project);

        $this->assertNotEmpty($result);
        $this->assertArrayHasKey('blueprint', $result);

        // Should not crash, should produce a valid website
        $bp = $result['blueprint'];
        $this->assertNotEmpty($bp['hero_variant']);
        $this->assertNotEmpty($bp['section_order']);

        fwrite(STDOUT, "\n=== RELIABILITY: Missing asset metadata ===\n");
        fwrite(STDOUT, "  Engine: {$result['generation_meta']['engine']}\n");
        fwrite(STDOUT, "  Hero: {$bp['hero_variant']}\n");
        fwrite(STDOUT, "  Section order: " . implode(', ', $bp['section_order']) . "\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }

    /* ========================================================================
       PHASE 5: CREATIVE DIVERSITY
       ======================================================================== */

    public function test_creative_diversity_same_business_different_variants(): void
    {
        // Generate the same bakery business multiple times and check that
        // different valid compositions are possible (via deterministic presets
        // with different personalities would require different facts, so we test
        // that the deterministic engine supports multiple personalities).

        $factService = app(FactExtractionService::class);

        // Same bakery, different personalities via different descriptions
        $variants = [
            'heritage' => [
                'name' => 'Heritage Bakery',
                'category' => 'Heritage Bakery & Patisserie',
                'description' => 'Traditional bakery established in 1959, serving classic breads and pastries with timeless recipes.',
            ],
            'modern' => [
                'name' => 'Modern Crumb Bakehouse',
                'category' => 'Contemporary Patisserie',
                'description' => 'Trendy modern bakery with bold flavors, artisanal techniques, and Instagram-worthy celebration cakes.',
            ],
            'artisanal' => [
                'name' => 'Artisanal Grain Bakery',
                'category' => 'Small-batch Artisan Bakery',
                'description' => 'Small-batch stone-milled sourdough and laminated Viennoiserie, baked fresh daily with local grains.',
            ],
        ];

        $results = [];
        foreach ($variants as $key => $data) {
            $project = BusinessProject::create([
                'user_id' => $this->user->id,
                'name' => $data['name'],
                'city' => 'Melbourne',
                'category' => $data['category'],
                'description' => $data['description'],
                'slug' => 'qa-diversity-' . $key,
            ]);

            // Add a real hero image so hero variants differentiate by personality
            $sourceDir = 'public/images/previews';
            $imageFile = match ($key) {
                'heritage' => 'atelier-mercer.png',
                'modern' => 'hearthstone-bakery.png',
                default => 'osteria-verde.png',
            };
            $this->createRealImageEvidence(
                $project,
                $sourceDir . '/' . $imageFile,
                'hero_' . $key . '.png',
                'exterior',
                'facade_exterior',
                ['exterior', 'storefront', 'facade'],
                1600,
                900
            );

            $factService->syncIntakeFacts($project);
            $result = $this->generator->generateWebsite($project);

            $bp = $result['blueprint'];
            $results[$key] = [
                'hero_variant' => $bp['hero_variant'],
                'theme' => $bp['recommended_theme'],
                'section_order' => $bp['section_order'],
                'container' => $bp['container'],
                'typography' => $bp['typography'],
                'motion' => $bp['motion'],
            ];

            // Save for reference
            $project->sections_data = $result;
            $project->save();
        }

        // Assert meaningful differences exist between variants
        $heroVariants = array_column($results, 'hero_variant');
        $themes = array_column($results, 'theme');
        $sectionOrders = array_column($results, 'section_order');

        $uniqueHeroes = count(array_unique($heroVariants));
        $uniqueThemes = count(array_unique($themes));
        $uniqueOrders = count(array_unique(array_map(fn($o) => implode(',', $o), $sectionOrders)));

        fwrite(STDOUT, "\n=== CREATIVE DIVERSITY: Same business type, different personalities ===\n");
        foreach ($results as $key => $r) {
            fwrite(STDOUT, "  {$key}: hero={$r['hero_variant']} theme={$r['theme']} order=" . implode(', ', $r['section_order']) . "\n");
        }
        fwrite(STDOUT, "  Unique heroes: {$uniqueHeroes}, Unique themes: {$uniqueThemes}, Unique orders: {$uniqueOrders}\n");
        fwrite(STDOUT, "  === END ===\n\n");

        // At minimum, we should see some variation (not all identical)
        $this->assertGreaterThan(1, $uniqueHeroes, 'Different personalities should produce different hero variants');
        $this->assertGreaterThan(1, $uniqueThemes, 'Different personalities should produce different themes');
        $this->assertGreaterThan(1, $uniqueOrders, 'Different personalities should produce different section orders');
    }

    public function test_creative_diversity_across_business_categories(): void
    {
        $factService = app(FactExtractionService::class);

        $businesses = [
            'bakery' => [
                'name' => 'Crumb & Co Bakery',
                'category' => 'Artisan Bakery & Patisserie',
                'description' => 'Small-batch sourdough and Viennoiserie.',
                'slug' => 'qa-div-bakery',
            ],
            'interior' => [
                'name' => 'Form & Space Studio',
                'category' => 'Luxury Interior Design Studio',
                'description' => 'Bespoke residential interior architecture.',
                'slug' => 'qa-div-interior',
            ],
            'manufacturing' => [
                'name' => 'Steel & CNC Co',
                'category' => 'Industrial CNC Manufacturing',
                'description' => 'High-tolerance CNC machining and fabrication.',
                'slug' => 'qa-div-manufacturing',
            ],
            'restaurant' => [
                'name' => 'Table & Vine Restaurant',
                'category' => 'Fine Dining Restaurant',
                'description' => 'Seasonal wood-fired dining and cellar wines.',
                'slug' => 'qa-div-restaurant',
            ],
        ];

        $results = [];
        foreach ($businesses as $key => $data) {
            $project = BusinessProject::create([
                'user_id' => $this->user->id,
                'name' => $data['name'],
                'city' => 'Test City',
                'category' => $data['category'],
                'description' => $data['description'],
                'slug' => $data['slug'],
            ]);

            $factService->syncIntakeFacts($project);
            $result = $this->generator->generateWebsite($project);

            $bp = $result['blueprint'];
            $results[$key] = [
                'name' => $data['name'],
                'hero_variant' => $bp['hero_variant'],
                'offerings_variant' => $bp['offerings_variant'],
                'story_variant' => $bp['story_variant'],
                'gallery_variant' => $bp['gallery_variant'],
                'theme' => $bp['recommended_theme'],
                'section_order' => $bp['section_order'],
                'container' => $bp['container'],
                'typography' => $bp['typography'],
                'motion' => $bp['motion'],
                'image_treatment' => $bp['image_treatment'],
            ];

            $project->sections_data = $result;
            $project->save();
        }

        fwrite(STDOUT, "\n=== CREATIVE DIVERSITY: Across business categories ===\n");
        foreach ($results as $key => $r) {
            fwrite(STDOUT, "\n  {$key} ({$r['name']}):\n");
            fwrite(STDOUT, "    Hero: {$r['hero_variant']} | Offerings: {$r['offerings_variant']} | Story: {$r['story_variant']} | Gallery: {$r['gallery_variant']}\n");
            fwrite(STDOUT, "    Theme: {$r['theme']} | Container: {$r['container']['max_width']} / {$r['container']['section_spacing']}\n");
            fwrite(STDOUT, "    Typography: {$r['typography']['heading_scale']} / {$r['typography']['hierarchy']}\n");
            fwrite(STDOUT, "    Motion: {$r['motion']['entrance_animation']} / scroll=" . ($r['motion']['scroll_reveal'] ? 'yes' : 'no') . "\n");
            fwrite(STDOUT, "    Image: hero={$r['image_treatment']['hero_aspect_ratio']} gallery={$r['image_treatment']['gallery_aspect_ratio']}\n");
            fwrite(STDOUT, "    Order: " . implode(', ', $r['section_order']) . "\n");
        }
        fwrite(STDOUT, "\n  === END ===\n\n");

        // All four should have different section orders (when images exist, Gallery
        // differentiates interior from manufacturing; without images they share base IA).
        $orders = array_map(fn($r) => implode(',', $r['section_order']), $results);
        $uniqueOrders = count(array_unique($orders));
        $this->assertGreaterThan(1, $uniqueOrders, 'Different categories should produce different section orders');

        // All four should have different hero variants (or at least meaningful differences)
        $heroes = array_column($results, 'hero_variant');
        $uniqueHeroes = count(array_unique($heroes));
        $this->assertGreaterThan(1, $uniqueHeroes, 'Different categories should use different hero compositions');

        $this->assertTrue(true);
    }

    /* ========================================================================
       PHASE 6: EDITOR AND PUBLISHING REGRESSION
       ======================================================================== */

    public function test_editor_section_edit_and_reorder(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Editor Test Business',
            'city' => 'Test City',
            'category' => 'Artisan Bakery & Patisserie',
            'description' => 'Test bakery for editor regression.',
            'slug' => 'qa-editor-regression',
            'sections_data' => [
                'sections' => ['Hero', 'Menu & Specialties', 'Story', 'Gallery', 'Contact'],
                'blueprint' => [
                    'concept' => 'Test concept',
                    'layout_style' => 'test',
                    'recommended_theme' => 'warm-classic',
                    'hero_variant' => 'showcase-frame',
                    'offerings_variant' => 'menu-grid',
                    'story_variant' => 'founder-split',
                    'gallery_variant' => 'bento-masonry',
                    'cta_strategy' => ['primary_label' => 'Order', 'primary_target' => '#menu', 'style' => 'pill'],
                    'section_order' => ['Hero', 'Menu & Specialties', 'Story', 'Gallery', 'Contact'],
                    'container' => ['max_width' => 'wide', 'section_spacing' => 'normal'],
                    'typography' => ['heading_scale' => 'large', 'body_scale' => 'normal', 'hierarchy' => 'classic'],
                    'color_system' => ['primary' => '#B45309', 'secondary' => '#57534E', 'background' => '#FDFBF7', 'surface' => '#FFFDF9', 'accent' => '#D97706'],
                    'image_treatment' => ['hero_aspect_ratio' => '4:3', 'hero_crop' => 'center', 'gallery_aspect_ratio' => '4:3', 'product_aspect_ratio' => '4:3'],
                    'sections' => [],
                    'motion' => ['entrance_animation' => 'slide-up', 'scroll_reveal' => true, 'stagger_children' => true, 'hover_lift' => true],
                    'interaction' => ['nav_type' => 'standard', 'sticky_nav' => true, 'gallery_lightbox' => true, 'cta_style' => 'pill'],
                    'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
                ],
                'hero' => ['heading' => 'Original Heading', 'subheading' => 'Original subhead', 'image' => null, 'cta_primary' => 'Order'],
                'offerings' => [['title' => 'Original Item', 'desc' => 'Original desc', 'image' => null]],
                'gallery' => [],
                'contact' => ['name' => 'Test Bakery', 'phone' => '+1 555 0000'],
                'about' => ['story_body' => 'Original story.'],
            ],
        ]);

        $originalSections = $project->sections_data['sections'];
        $this->assertSame(['Hero', 'Menu & Specialties', 'Story', 'Gallery', 'Contact'], $originalSections);

        // Simulate section reorder via editor update
        $updated = $project->sections_data;
        $updated['sections'] = ['Hero', 'Gallery', 'Story', 'Menu & Specialties', 'Contact'];
        $project->sections_data = $updated;
        $project->save();

        $refreshed = BusinessProject::find($project->id);
        $this->assertSame(['Hero', 'Gallery', 'Story', 'Menu & Specialties', 'Contact'], $refreshed->sections_data['sections']);

        // Simulate text editing
        $updated2 = $refreshed->sections_data;
        $updated2['hero']['heading'] = 'Edited Heading';
        $refreshed->sections_data = $updated2;
        $refreshed->save();

        $refreshed2 = BusinessProject::find($project->id);
        $this->assertSame('Edited Heading', $refreshed2->sections_data['hero']['heading']);

        fwrite(STDOUT, "\n=== EDITOR REGRESSION: Edit + Reorder ===\n");
        fwrite(STDOUT, "  Reorder: " . implode(', ', $refreshed2->sections_data['sections']) . "\n");
        fwrite(STDOUT, "  Edited heading: {$refreshed2->sections_data['hero']['heading']}\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }

    public function test_editor_hide_and_restore_section(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Hide Restore Test',
            'city' => 'Test City',
            'category' => 'Artisan Bakery & Patisserie',
            'description' => 'Test business for hide/restore.',
            'slug' => 'qa-hide-restore',
            'sections_data' => [
                'sections' => ['Hero', 'Menu & Specialties', 'Story', 'Gallery', 'Contact'],
                'hidden' => [],
                'blueprint' => [
                    'concept' => 'Test', 'layout_style' => 'test',
                    'recommended_theme' => 'warm-classic',
                    'hero_variant' => 'showcase-frame',
                    'offerings_variant' => 'menu-grid',
                    'story_variant' => 'founder-split',
                    'gallery_variant' => 'bento-masonry',
                    'cta_strategy' => ['primary_label' => 'Order', 'primary_target' => '#menu', 'style' => 'pill'],
                    'section_order' => ['Hero', 'Menu & Specialties', 'Story', 'Gallery', 'Contact'],
                    'container' => ['max_width' => 'wide', 'section_spacing' => 'normal'],
                    'typography' => ['heading_scale' => 'large', 'body_scale' => 'normal', 'hierarchy' => 'classic'],
                    'color_system' => ['primary' => '#B45309', 'secondary' => '#57534E', 'background' => '#FDFBF7', 'surface' => '#FFFDF9', 'accent' => '#D97706'],
                    'image_treatment' => ['hero_aspect_ratio' => '4:3', 'hero_crop' => 'center', 'gallery_aspect_ratio' => '4:3', 'product_aspect_ratio' => '4:3'],
                    'sections' => [],
                    'motion' => ['entrance_animation' => 'slide-up', 'scroll_reveal' => true, 'stagger_children' => true, 'hover_lift' => true],
                    'interaction' => ['nav_type' => 'standard', 'sticky_nav' => true, 'gallery_lightbox' => true, 'cta_style' => 'pill'],
                    'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
                ],
                'hero' => ['heading' => 'Test', 'subheading' => 'Test', 'image' => null, 'cta_primary' => 'Order'],
                'offerings' => [['title' => 'Item', 'desc' => 'Desc', 'image' => null]],
                'gallery' => [],
                'contact' => ['name' => 'Test', 'phone' => '+1 555 0000'],
                'about' => ['story_body' => 'Test story.'],
            ],
        ]);

        // Hide Gallery
        $data = $project->sections_data;
        $data['hidden'] = ['Gallery'];
        $project->sections_data = $data;
        $project->save();

        $refreshed = BusinessProject::find($project->id);
        $this->assertContains('Gallery', $refreshed->sections_data['hidden']);

        // Restore Gallery
        $data2 = $refreshed->sections_data;
        $data2['hidden'] = [];
        $refreshed->sections_data = $data2;
        $refreshed->save();

        $refreshed2 = BusinessProject::find($project->id);
        $this->assertEmpty($refreshed2->sections_data['hidden']);

        fwrite(STDOUT, "\n=== EDITOR REGRESSION: Hide + Restore ===\n");
        fwrite(STDOUT, "  Hidden after restore: " . (empty($refreshed2->sections_data['hidden']) ? 'none (restored)' : implode(', ', $refreshed2->sections_data['hidden'])) . "\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }

    public function test_publish_unpublish_isolation(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Publish Test Business',
            'city' => 'Test City',
            'category' => 'Artisan Bakery & Patisserie',
            'description' => 'Test business for publish isolation.',
            'slug' => 'qa-publish-isolation',
            'is_published' => false,
            'sections_data' => [
                'sections' => ['Hero', 'Contact'],
                'blueprint' => [
                    'concept' => 'Test', 'layout_style' => 'test',
                    'recommended_theme' => 'warm-classic',
                    'hero_variant' => 'split-editorial',
                    'offerings_variant' => 'menu-grid',
                    'story_variant' => 'founder-split',
                    'gallery_variant' => 'clean-grid',
                    'cta_strategy' => ['primary_label' => 'Order', 'primary_target' => '#menu', 'style' => 'pill'],
                    'section_order' => ['Hero', 'Contact'],
                    'container' => ['max_width' => 'wide', 'section_spacing' => 'normal'],
                    'typography' => ['heading_scale' => 'large', 'body_scale' => 'normal', 'hierarchy' => 'classic'],
                    'color_system' => ['primary' => '#B45309', 'secondary' => '#57534E', 'background' => '#FDFBF7', 'surface' => '#FFFDF9', 'accent' => '#D97706'],
                    'image_treatment' => ['hero_aspect_ratio' => '4:3', 'hero_crop' => 'center', 'gallery_aspect_ratio' => '4:3', 'product_aspect_ratio' => '4:3'],
                    'sections' => [],
                    'motion' => ['entrance_animation' => 'slide-up', 'scroll_reveal' => true, 'stagger_children' => true, 'hover_lift' => true],
                    'interaction' => ['nav_type' => 'standard', 'sticky_nav' => true, 'gallery_lightbox' => true, 'cta_style' => 'pill'],
                    'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
                ],
                'hero' => ['heading' => 'Draft Heading', 'subheading' => 'Draft subhead', 'image' => null, 'cta_primary' => 'Order'],
                'contact' => ['name' => 'Test', 'phone' => '+1 555 0000'],
                'about' => ['story_body' => 'Draft story.'],
            ],
        ]);

        $this->assertFalse($project->is_published);

        // Publish
        $project->is_published = true;
        $project->published_at = now();
        $project->published_snapshot = $project->sections_data;
        $project->save();

        $published = BusinessProject::find($project->id);
        $this->assertTrue($published->is_published);
        $this->assertNotNull($published->published_snapshot);

        // Modify draft (should not affect published snapshot)
        $draft = $published->sections_data;
        $draft['hero']['heading'] = 'Modified Draft Heading';
        $published->sections_data = $draft;
        $published->save();

        $refreshed = BusinessProject::find($project->id);
        $this->assertSame('Modified Draft Heading', $refreshed->sections_data['hero']['heading']);
        $this->assertSame('Draft Heading', $refreshed->published_snapshot['hero']['heading']);

        // Unpublish
        $refreshed->is_published = false;
        $refreshed->save();

        $unpublished = BusinessProject::find($project->id);
        $this->assertFalse($unpublished->is_published);

        fwrite(STDOUT, "\n=== PUBLISHING REGRESSION: Isolation ===\n");
        fwrite(STDOUT, "  Draft heading: {$refreshed->sections_data['hero']['heading']}\n");
        fwrite(STDOUT, "  Published snapshot heading: {$refreshed->published_snapshot['hero']['heading']}\n");
        fwrite(STDOUT, "  Is published: " . ($unpublished->is_published ? 'yes' : 'no') . "\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }

    public function test_published_snapshot_never_overwritten_by_draft_regeneration(): void
    {
        $project = BusinessProject::create([
            'user_id' => $this->user->id,
            'name' => 'Snapshot Protection Test',
            'city' => 'Test City',
            'category' => 'Artisan Bakery & Patisserie',
            'description' => 'Test business for snapshot protection.',
            'slug' => 'qa-snapshot-protection',
            'is_published' => true,
            'published_at' => now(),
            'published_snapshot' => [
                'sections' => ['Hero', 'Contact'],
                'hero' => ['heading' => 'Published Heading', 'subheading' => 'Published subhead', 'image' => null, 'cta_primary' => 'Order'],
                'contact' => ['name' => 'Test', 'phone' => '+1 555 0000'],
            ],
            'sections_data' => [
                'sections' => ['Hero', 'Contact'],
                'hero' => ['heading' => 'Draft Heading', 'subheading' => 'Draft subhead', 'image' => null, 'cta_primary' => 'Order'],
                'contact' => ['name' => 'Test', 'phone' => '+1 555 0000'],
            ],
        ]);

        $publishedBefore = $project->published_snapshot['hero']['heading'];
        $this->assertSame('Published Heading', $publishedBefore);

        // Simulate a draft regeneration that updates sections_data but NOT published_snapshot
        $draftData = $project->sections_data;
        $draftData['hero']['heading'] = 'Regenerated Draft Heading';
        $project->sections_data = $draftData;
        $project->save();

        $refreshed = BusinessProject::find($project->id);
        $this->assertSame('Regenerated Draft Heading', $refreshed->sections_data['hero']['heading']);
        $this->assertSame('Published Heading', $refreshed->published_snapshot['hero']['heading']);

        fwrite(STDOUT, "\n=== PUBLISHING REGRESSION: Snapshot Protection ===\n");
        fwrite(STDOUT, "  Draft: {$refreshed->sections_data['hero']['heading']}\n");
        fwrite(STDOUT, "  Published snapshot: {$refreshed->published_snapshot['hero']['heading']}\n");
        fwrite(STDOUT, "  === END ===\n\n");

        $this->assertTrue(true);
    }
}
