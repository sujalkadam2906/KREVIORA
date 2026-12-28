<?php

namespace Tests\Unit;

use App\Models\BusinessProject;
use App\Services\DesignBlueprintSchema;
use App\Services\WebsiteValidationService;
use PHPUnit\Framework\TestCase;

class DesignBlueprintSchemaTest extends TestCase
{
    public function test_valid_blueprint_is_preserved(): void
    {
        $raw = [
            'concept' => 'Warm Artisanal Craftsmanship',
            'layout_style' => 'editorial-warm',
            'recommended_theme' => 'editorial-botanical',
            'hero_variant' => 'full-bleed-overlay',
            'offerings_variant' => 'menu-grid',
            'story_variant' => 'editorial-pullquote',
            'gallery_variant' => 'bento-masonry',
            'cta_strategy' => [
                'primary_label' => 'Order Fresh Bake',
                'primary_target' => '#products',
                'style' => 'pill',
            ],
            'section_order' => ['Hero', 'Product Showcase', 'Story', 'Contact'],
        ];

        $result = DesignBlueprintSchema::validateAndNormalize(
            $raw,
            'dining',
            ['Hero', 'Story', 'Product Showcase', 'Contact']
        );

        $this->assertTrue($result['is_valid']);
        $this->assertEmpty($result['errors']);
        $this->assertSame('editorial-botanical', $result['blueprint']['recommended_theme']);
        $this->assertSame('full-bleed-overlay', $result['blueprint']['hero_variant']);
        $this->assertSame(['Hero', 'Product Showcase', 'Story', 'Contact'], $result['blueprint']['section_order']);
    }

    public function test_invalid_or_incomplete_blueprint_falls_back_safely(): void
    {
        $raw = [
            'concept' => '',
            'recommended_theme' => 'neon-cyberpunk-unknown',
            'hero_variant' => '3d-spinning-cube',
            'offerings_variant' => 'invalid-grid',
            'cta_strategy' => [
                'primary_label' => '',
                'primary_target' => 'javascript:alert(1)',
                'style' => 'glowing',
            ],
            'section_order' => ['Invented Fake Section', 'Story'],
        ];

        $result = DesignBlueprintSchema::validateAndNormalize(
            $raw,
            'general',
            ['Hero', 'Story', 'Services', 'Contact']
        );

        $this->assertFalse($result['is_valid']);
        $this->assertNotEmpty($result['errors']);
        $this->assertContains($result['blueprint']['recommended_theme'], DesignBlueprintSchema::THEMES);
        $this->assertContains($result['blueprint']['hero_variant'], DesignBlueprintSchema::HERO_VARIANTS);
        $this->assertContains($result['blueprint']['offerings_variant'], DesignBlueprintSchema::OFFERINGS_VARIANTS);
        $this->assertSame('#contact', $result['blueprint']['cta_strategy']['primary_target']);
        $this->assertSame('Hero', $result['blueprint']['section_order'][0]);
        $this->assertContains('Services', $result['blueprint']['section_order']);
        $this->assertNotContains('Invented Fake Section', $result['blueprint']['section_order']);
    }

    public function test_legacy_sections_data_without_blueprint_remains_backward_compatible(): void
    {
        $validator = new WebsiteValidationService();
        $project = new BusinessProject(['name' => 'Legacy Bakery', 'city' => 'Pune']);

        $legacyData = [
            'sections' => ['Hero', 'Story', 'Contact'],
            'hero' => [
                'heading' => 'Legacy Bakery',
                'subheading' => 'Fresh bread daily.',
            ],
        ];

        $validated = $validator->validateAndRepair($legacyData, $project);

        $this->assertTrue($validated['is_valid']);
        $this->assertArrayNotHasKey('blueprint', $validated['data']);
        $this->assertSame('Legacy Bakery', $validated['data']['hero']['heading']);
    }

    public function test_owner_customization_detection_preserves_explicit_user_choice(): void
    {
        $this->assertFalse(DesignBlueprintSchema::isOwnerCustomized(null));
        $this->assertFalse(DesignBlueprintSchema::isOwnerCustomized(['theme' => 'elegant-premium']));
        $this->assertFalse(DesignBlueprintSchema::isOwnerCustomized(['theme' => 'modern-minimal', 'user_customized' => false]));
        $this->assertTrue(DesignBlueprintSchema::isOwnerCustomized(['theme' => 'bold-contemporary', 'user_customized' => true]));
    }
}
