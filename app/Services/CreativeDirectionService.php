<?php

namespace App\Services;

use App\Models\BusinessProject;
use Illuminate\Support\Facades\Log;

class CreativeDirectionService
{
    protected GeminiService $gemini;

    public function __construct(GeminiService $gemini)
    {
        $this->gemini = $gemini;
    }

    /**
     * Build a grounded BusinessProfile from verified facts and classified assets.
     * Never invents facts, certifications, awards, or locations.
     */
    public function analyzeBusiness(BusinessProject $project, array $facts, array $organizedAssets = []): array
    {
        $name = $facts['name'] ?? $project->name;
        $city = $facts['city'] ?? $project->city;
        $category = trim((string) ($facts['category'] ?? $project->category ?? 'Local business'));
        $description = trim((string) ($facts['description'] ?? $project->description ?? ''));
        $textBlob = strtolower($category . ' ' . $description . ' ' . implode(' ', (array) ($facts['offerings'] ?? [])));

        $niche = $this->inferNiche($textBlob, $category);
        $personality = $this->inferPersonality($niche, $textBlob);
        $conversionGoal = $this->inferConversionGoal($niche, $facts);
        $targetAudience = $this->inferAudience($niche);
        $pricePositioning = $this->inferPricePositioning($textBlob);

        $heroCandidate = $organizedAssets['hero_candidate'] ?? null;
        $heroWidth = (int) ($heroCandidate['width'] ?? 0);
        $heroHeight = (int) ($heroCandidate['height'] ?? 0);

        $assetProfile = [
            'has_logo' => !empty($organizedAssets['logo']['url']),
            'has_hero_image' => !empty($heroCandidate['url']),
            'hero_is_landscape' => $heroWidth > 0 && $heroHeight > 0 ? ($heroWidth >= $heroHeight) : !empty($heroCandidate['url']),
            'gallery_count' => count($organizedAssets['gallery'] ?? []),
            'product_image_count' => count($organizedAssets['food_and_products'] ?? []),
            'has_founder_photo' => !empty($organizedAssets['founder']['url']),
        ];

        return [
            'business_name' => $name,
            'city' => $city,
            'category' => $category,
            'niche' => $niche,
            'target_audience' => $targetAudience,
            'brand_personality' => $personality,
            'primary_conversion_goal' => $conversionGoal,
            'price_positioning' => $pricePositioning,
            'asset_profile' => $assetProfile,
        ];
    }

    /**
     * Determine creative direction using Gemini AI (when configured) with
     * schema validation and deterministic fallback.
     *
     * @return array{business_profile: array, blueprint: array, source: string}
     */
    public function determineCreativeDirection(
        BusinessProject $project,
        array $facts,
        array $eligibleSections,
        string $categoryKey,
        array $organizedAssets = [],
        bool $allowAi = true
    ): array {
        $profile = $this->analyzeBusiness($project, $facts, $organizedAssets);

        if ($allowAi && $this->gemini->isConfigured()) {
            $aiRaw = $this->requestAiBlueprint($profile, $facts, $eligibleSections);
            if ($aiRaw !== null) {
                $validated = DesignBlueprintSchema::validateAndNormalize($aiRaw, $categoryKey, $eligibleSections);
                $blueprint = $this->applyAssetConstraints($validated['blueprint'], $profile['asset_profile'], $profile['niche']);

                return [
                    'business_profile' => $profile,
                    'blueprint' => $blueprint,
                    'source' => $validated['is_valid'] ? 'gemini' : 'gemini_repaired',
                ];
            }

            Log::info('CreativeDirectionService falling back to deterministic direction', [
                'project_id' => $project->id,
                'niche' => $profile['niche'],
            ]);
        }

        $blueprint = $this->deterministicCreativeDirection($profile, $eligibleSections, $categoryKey);
        $blueprint = $this->applyAssetConstraints($blueprint, $profile['asset_profile'], $profile['niche']);

        return [
            'business_profile' => $profile,
            'blueprint' => $blueprint,
            'source' => 'deterministic',
        ];
    }

    /**
     * Produce a business-specific deterministic creative blueprint when AI is unavailable or invalid.
     * The direction varies by niche AND brand personality so two businesses in the same category
     * can produce distinctly different websites when their brands differ.
     */
    public function deterministicCreativeDirection(array $profile, array $eligibleSections, string $categoryKey): array
    {
        $niche = $profile['niche'] ?? 'general';
        $personality = $profile['brand_personality'] ?? 'clean-professional';
        $conversionGoal = $profile['primary_conversion_goal'] ?? 'contact_inquiry';
        $pricePositioning = $profile['price_positioning'] ?? null;
        $hasHero = (bool) ($profile['asset_profile']['has_hero_image'] ?? false);
        $galleryCount = (int) ($profile['asset_profile']['gallery_count'] ?? 0);

        $preset = $this->selectPreset($niche, $personality, $pricePositioning, $conversionGoal, $hasHero, $categoryKey, $eligibleSections);

        $orderedSections = $this->orderEligibleSections($preset['preferred_order'], $eligibleSections);

        $sectionCompositions = $this->buildSectionCompositions($orderedSections, $preset, $hasHero, $galleryCount);

        $motion = $this->motionConfig($preset['motion_style'] ?? 'restrained', $personality);
        $interaction = $this->interactionConfig($niche, $conversionGoal, $galleryCount > 0);
        $imageTreatment = $this->imageTreatmentConfig($niche, $hasHero, $galleryCount > 0);

        $raw = [
            'concept' => $preset['concept'],
            'layout_style' => $preset['layout_style'],
            'recommended_theme' => $preset['recommended_theme'],
            'hero_variant' => $preset['hero_variant'],
            'offerings_variant' => $preset['offerings_variant'],
            'story_variant' => $preset['story_variant'],
            'gallery_variant' => $preset['gallery_variant'],
            'cta_strategy' => [
                'primary_label' => $preset['cta_label'],
                'primary_target' => $preset['cta_target'],
                'style' => $preset['cta_style'],
            ],
            'section_order' => $orderedSections,
            'container' => $preset['container'],
            'typography' => $preset['typography'],
            'color_system' => $preset['color_system'],
            'image_treatment' => $imageTreatment,
            'sections' => $sectionCompositions,
            'motion' => $motion,
            'interaction' => $interaction,
            'responsive' => $preset['responsive'],
        ];

        return DesignBlueprintSchema::validateAndNormalize($raw, $categoryKey, $eligibleSections)['blueprint'];
    }

    /**
     * Select a creative preset keyed by niche + brand personality (+ price positioning).
     * This ensures same-category businesses with different personalities look different.
     */
    protected function selectPreset(string $niche, string $personality, ?string $pricePositioning, string $conversionGoal, bool $hasHero, string $categoryKey, array $eligibleSections): array
    {
        $isPremium = $pricePositioning === 'premium';
        $isB2B = $pricePositioning === 'b2b_commercial';

        return match ([
            'niche' => $niche,
            'personality' => $personality,
        ]) {
            /* ------------------------------------------------ Bakery ------------------------------------------------ */
            ['niche' => 'bakery_patisserie', 'personality' => 'artisanal-warm'] => [
                'concept' => 'Warm Artisanal Craftsmanship & Appetising Product Showcase',
                'layout_style' => 'artisanal-warm',
                'recommended_theme' => 'warm-classic',
                'hero_variant' => $hasHero ? 'showcase-frame' : $this->noHeroVariant($niche, $personality),
                'offerings_variant' => 'menu-grid',
                'story_variant' => 'founder-split',
                'gallery_variant' => 'bento-masonry',
                'cta_label' => 'Explore Specialties',
                'cta_target' => '#menu',
                'cta_style' => 'pill',
                'motion_style' => 'gentle',
                'preferred_order' => ['Hero', 'Menu & Specialties', 'Story', 'Gallery', 'Branches', 'FAQs', 'Contact'],
                'container' => ['max_width' => 'wide', 'section_spacing' => 'spacious'],
                'typography' => ['heading_scale' => 'large', 'body_scale' => 'relaxed', 'hierarchy' => 'classic'],
                'color_system' => ['primary' => '#B45309', 'secondary' => '#57534E', 'background' => '#FDFBF7', 'surface' => '#FFFDF9', 'accent' => '#D97706'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],
            ['niche' => 'bakery_patisserie', 'personality' => 'heritage-traditional'] => [
                'concept' => 'Heritage Bakery & Timeless Craft',
                'layout_style' => 'heritage-formal',
                'recommended_theme' => 'elegant-premium',
                'hero_variant' => $hasHero ? 'full-bleed-overlay' : 'split-editorial',
                'offerings_variant' => 'menu-grid',
                'story_variant' => 'editorial-pullquote',
                'gallery_variant' => 'clean-grid',
                'cta_label' => 'Visit Us',
                'cta_target' => '#contact',
                'cta_style' => 'solid',
                'motion_style' => 'restrained',
                'preferred_order' => ['Hero', 'Story', 'Menu & Specialties', 'Gallery', 'Contact'],
                'container' => ['max_width' => 'constrained', 'section_spacing' => 'generous'],
                'typography' => ['heading_scale' => 'monumental', 'body_scale' => 'normal', 'hierarchy' => 'editorial'],
                'color_system' => ['primary' => '#78350F', 'secondary' => '#44403C', 'background' => '#FAF8F5', 'surface' => '#FFFFFF', 'accent' => '#8B6F47'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],
            ['niche' => 'bakery_patisserie', 'personality' => 'modern-trendy'] => [
                'concept' => 'Contemporary Patisserie & Bold Product Statements',
                'layout_style' => 'modern-bold',
                'recommended_theme' => 'bold-contemporary',
                'hero_variant' => $hasHero ? 'showcase-frame' : $this->noHeroVariant($niche, $personality),
                'offerings_variant' => 'editorial-cards',
                'story_variant' => 'founder-split',
                'gallery_variant' => 'bento-masonry',
                'cta_label' => 'Order Online',
                'cta_target' => '#contact',
                'cta_style' => 'pill',
                'motion_style' => 'expressive',
                'preferred_order' => ['Hero', 'Menu & Specialties', 'Gallery', 'Story', 'Contact'],
                'container' => ['max_width' => 'full-bleed', 'section_spacing' => 'normal'],
                'typography' => ['heading_scale' => 'monumental', 'body_scale' => 'compact', 'hierarchy' => 'minimal'],
                'color_system' => ['primary' => '#E2B357', 'secondary' => '#CBD5E1', 'background' => '#0F1115', 'surface' => '#181B22', 'accent' => '#F0C775'],
                'responsive' => ['mobile_stack_images_first' => false, 'tablet_columns' => 2],
            ],

            /* ------------------------------------------- Interior Design ------------------------------------------- */
            ['niche' => 'interior_design', 'personality' => 'editorial-luxury'] => [
                'concept' => 'Editorial Portfolio-Led Luxury & Spatial Storytelling',
                'layout_style' => 'editorial-luxury',
                'recommended_theme' => 'elegant-premium',
                'hero_variant' => $hasHero ? 'full-bleed-overlay' : $this->noHeroVariant($niche, $personality),
                'offerings_variant' => 'editorial-cards',
                'story_variant' => 'editorial-pullquote',
                'gallery_variant' => 'bento-masonry',
                'cta_label' => 'Book a Consultation',
                'cta_target' => '#contact',
                'cta_style' => 'solid',
                'motion_style' => 'restrained',
                'preferred_order' => ['Hero', 'Gallery', 'Services', 'Story', 'Contact'],
                'container' => ['max_width' => 'constrained', 'section_spacing' => 'generous'],
                'typography' => ['heading_scale' => 'monumental', 'body_scale' => 'relaxed', 'hierarchy' => 'editorial'],
                'color_system' => ['primary' => '#1C1917', 'secondary' => '#44403C', 'background' => '#FAF8F5', 'surface' => '#FFFFFF', 'accent' => '#8B6F47'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],
            ['niche' => 'interior_design', 'personality' => 'minimal-architectural'] => [
                'concept' => 'Architectural Minimalism & Quiet Materiality',
                'layout_style' => 'architectural-minimal',
                'recommended_theme' => 'modern-minimal',
                'hero_variant' => $hasHero ? 'full-bleed-overlay' : $this->noHeroVariant($niche, $personality),
                'offerings_variant' => 'capability-rows',
                'story_variant' => 'editorial-pullquote',
                'gallery_variant' => 'clean-grid',
                'cta_label' => 'Start a Project',
                'cta_target' => '#contact',
                'cta_style' => 'sharp',
                'motion_style' => 'precise',
                'preferred_order' => ['Hero', 'Gallery', 'Services', 'Contact'],
                'container' => ['max_width' => 'wide', 'section_spacing' => 'spacious'],
                'typography' => ['heading_scale' => 'large', 'body_scale' => 'compact', 'hierarchy' => 'technical'],
                'color_system' => ['primary' => '#0F172A', 'secondary' => '#334155', 'background' => '#F8FAFC', 'surface' => '#FFFFFF', 'accent' => '#0F172A'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],
            ['niche' => 'interior_design', 'personality' => 'bold-creative'] => [
                'concept' => 'Expressive Interior Design & Asymmetric Composition',
                'layout_style' => 'creative-asymmetric',
                'recommended_theme' => 'bold-contemporary',
                'hero_variant' => $hasHero ? 'showcase-frame' : $this->noHeroVariant($niche, $personality),
                'offerings_variant' => 'editorial-cards',
                'story_variant' => 'founder-split',
                'gallery_variant' => 'bento-masonry',
                'cta_label' => 'View Portfolio',
                'cta_target' => '#gallery',
                'cta_style' => 'ghost',
                'motion_style' => 'expressive',
                'preferred_order' => ['Hero', 'Gallery', 'Story', 'Services', 'Contact'],
                'container' => ['max_width' => 'full-bleed', 'section_spacing' => 'normal'],
                'typography' => ['heading_scale' => 'monumental', 'body_scale' => 'normal', 'hierarchy' => 'minimal'],
                'color_system' => ['primary' => '#E2B357', 'secondary' => '#94A3B8', 'background' => '#0F1115', 'surface' => '#181B22', 'accent' => '#F0C775'],
                'responsive' => ['mobile_stack_images_first' => false, 'tablet_columns' => 2],
            ],

            /* ------------------------------------------- Restaurant Dining ------------------------------------------- */
            ['niche' => 'restaurant_dining', 'personality' => 'intimate-refined'] => [
                'concept' => 'Fine Dining Atmosphere & Curated Experience',
                'layout_style' => 'hospitality-editorial',
                'recommended_theme' => 'bold-contemporary',
                'hero_variant' => $hasHero ? 'full-bleed-overlay' : 'split-editorial',
                'offerings_variant' => 'menu-grid',
                'story_variant' => 'editorial-pullquote',
                'gallery_variant' => 'filmstrip',
                'cta_label' => 'Reserve a Table',
                'cta_target' => '#contact',
                'cta_style' => 'pill',
                'motion_style' => 'elegant',
                'preferred_order' => ['Hero', 'Menu & Specialties', 'Gallery', 'Story', 'Contact'],
                'container' => ['max_width' => 'constrained', 'section_spacing' => 'generous'],
                'typography' => ['heading_scale' => 'large', 'body_scale' => 'relaxed', 'hierarchy' => 'editorial'],
                'color_system' => ['primary' => '#E2B357', 'secondary' => '#CBD5E1', 'background' => '#0F1115', 'surface' => '#181B22', 'accent' => '#F0C775'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],
            ['niche' => 'restaurant_dining', 'personality' => 'hospitality-inviting'] => [
                'concept' => 'Warm Neighborhood Dining & Approachable Hospitality',
                'layout_style' => 'hospitality-warm',
                'recommended_theme' => 'bold-contemporary',
                'hero_variant' => $hasHero ? 'showcase-frame' : 'split-editorial',
                'offerings_variant' => 'menu-grid',
                'story_variant' => 'founder-split',
                'gallery_variant' => 'bento-masonry',
                'cta_label' => 'View Menu',
                'cta_target' => '#menu',
                'cta_style' => 'pill',
                'motion_style' => 'gentle',
                'preferred_order' => ['Hero', 'Menu & Specialties', 'Story', 'Gallery', 'Contact'],
                'container' => ['max_width' => 'wide', 'section_spacing' => 'normal'],
                'typography' => ['heading_scale' => 'moderate', 'body_scale' => 'relaxed', 'hierarchy' => 'classic'],
                'color_system' => ['primary' => '#E2B357', 'secondary' => '#CBD5E1', 'background' => '#0F1115', 'surface' => '#181B22', 'accent' => '#F0C775'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],
            ['niche' => 'restaurant_dining', 'personality' => 'modern-energetic'] => [
                'concept' => 'Contemporary Eating & Bold Visual Statements',
                'layout_style' => 'modern-dining',
                'recommended_theme' => 'tech-clean',
                'hero_variant' => $hasHero ? 'showcase-frame' : $this->noHeroVariant($niche, $personality),
                'offerings_variant' => 'editorial-cards',
                'story_variant' => 'timeline-stats',
                'gallery_variant' => 'clean-grid',
                'cta_label' => 'Book Now',
                'cta_target' => '#contact',
                'cta_style' => 'solid',
                'motion_style' => 'expressive',
                'preferred_order' => ['Hero', 'Menu & Specialties', 'Gallery', 'Story', 'Contact'],
                'container' => ['max_width' => 'wide', 'section_spacing' => 'spacious'],
                'typography' => ['heading_scale' => 'large', 'body_scale' => 'compact', 'hierarchy' => 'minimal'],
                'color_system' => ['primary' => '#2563EB', 'secondary' => '#475569', 'background' => '#FFFFFF', 'surface' => '#F8FAFC', 'accent' => '#1D4ED8'],
                'responsive' => ['mobile_stack_images_first' => false, 'tablet_columns' => 2],
            ],

            /* ---------------------------------------- Industrial Manufacturing ---------------------------------------- */
            ['niche' => 'industrial_manufacturing', 'personality' => 'industrial-authoritative'] => [
                'concept' => 'Technical Credibility, Engineering Capabilities & Direct RFQ',
                'layout_style' => 'industrial-structured',
                'recommended_theme' => 'industrial-precision',
                'hero_variant' => 'minimal-b2b',
                'offerings_variant' => 'spec-table',
                'story_variant' => 'timeline-stats',
                'gallery_variant' => 'clean-grid',
                'cta_label' => 'Request a Quote',
                'cta_target' => '#contact',
                'cta_style' => 'sharp',
                'motion_style' => 'precise',
                'preferred_order' => ['Hero', 'Services', 'Story', 'Gallery', 'Contact'],
                'container' => ['max_width' => 'wide', 'section_spacing' => 'normal'],
                'typography' => ['heading_scale' => 'large', 'body_scale' => 'compact', 'hierarchy' => 'technical'],
                'color_system' => ['primary' => '#C2410C', 'secondary' => '#374151', 'background' => '#F1F3F5', 'surface' => '#FFFFFF', 'accent' => '#9A3412'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],
            ['niche' => 'industrial_manufacturing', 'personality' => 'precision-engineered'] => [
                'concept' => 'Precision Manufacturing & Engineering Excellence',
                'layout_style' => 'precision-technical',
                'recommended_theme' => 'modern-minimal',
                'hero_variant' => $hasHero ? 'minimal-b2b' : $this->noHeroVariant($niche, $personality),
                'offerings_variant' => 'spec-table',
                'story_variant' => 'timeline-stats',
                'gallery_variant' => 'clean-grid',
                'cta_label' => 'Get a Quote',
                'cta_target' => '#contact',
                'cta_style' => 'sharp',
                'motion_style' => 'precise',
                'preferred_order' => ['Hero', 'Services', 'Story', 'Contact'],
                'container' => ['max_width' => 'constrained', 'section_spacing' => 'spacious'],
                'typography' => ['heading_scale' => 'moderate', 'body_scale' => 'compact', 'hierarchy' => 'technical'],
                'color_system' => ['primary' => '#0F172A', 'secondary' => '#334155', 'background' => '#F8FAFC', 'surface' => '#FFFFFF', 'accent' => '#0F172A'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],
            ['niche' => 'industrial_manufacturing', 'personality' => 'clean-professional'] => [
                'concept' => 'Industrial Capability & B2B Partnership',
                'layout_style' => 'industrial-clean',
                'recommended_theme' => 'tech-clean',
                'hero_variant' => $hasHero ? 'split-editorial' : 'minimal-b2b',
                'offerings_variant' => 'capability-rows',
                'story_variant' => 'timeline-stats',
                'gallery_variant' => 'clean-grid',
                'cta_label' => 'Contact Sales',
                'cta_target' => '#contact',
                'cta_style' => 'solid',
                'motion_style' => 'restrained',
                'preferred_order' => ['Hero', 'Services', 'Story', 'Gallery', 'Contact'],
                'container' => ['max_width' => 'wide', 'section_spacing' => 'normal'],
                'typography' => ['heading_scale' => 'moderate', 'body_scale' => 'normal', 'hierarchy' => 'minimal'],
                'color_system' => ['primary' => '#2563EB', 'secondary' => '#475569', 'background' => '#FFFFFF', 'surface' => '#F8FAFC', 'accent' => '#1D4ED8'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],

            /* ------------------------------------------- Tech Startup ------------------------------------------- */
            ['niche' => 'tech_startup', 'personality' => 'modern-product-led'] => [
                'concept' => 'Modern Product Clarity, Value Proposition & Conversion Focus',
                'layout_style' => 'product-saas',
                'recommended_theme' => 'tech-clean',
                'hero_variant' => $hasHero ? 'showcase-frame' : $this->noHeroVariant($niche, $personality),
                'offerings_variant' => 'capability-rows',
                'story_variant' => 'timeline-stats',
                'gallery_variant' => 'clean-grid',
                'cta_label' => 'Get Started',
                'cta_target' => '#contact',
                'cta_style' => 'solid',
                'motion_style' => 'expressive',
                'preferred_order' => ['Hero', 'Services', 'Story', 'Gallery', 'FAQs', 'Contact'],
                'container' => ['max_width' => 'wide', 'section_spacing' => 'spacious'],
                'typography' => ['heading_scale' => 'large', 'body_scale' => 'compact', 'hierarchy' => 'minimal'],
                'color_system' => ['primary' => '#2563EB', 'secondary' => '#475569', 'background' => '#FFFFFF', 'surface' => '#F8FAFC', 'accent' => '#1D4ED8'],
                'responsive' => ['mobile_stack_images_first' => false, 'tablet_columns' => 2],
            ],
            ['niche' => 'tech_startup', 'personality' => 'minimal-architectural'] => [
                'concept' => 'Quiet Confidence & Product-Led Growth',
                'layout_style' => 'saas-minimal',
                'recommended_theme' => 'modern-minimal',
                'hero_variant' => $hasHero ? 'centered-typographic' : 'centered-typographic',
                'offerings_variant' => 'capability-rows',
                'story_variant' => 'editorial-pullquote',
                'gallery_variant' => 'clean-grid',
                'cta_label' => 'Start Free',
                'cta_target' => '#contact',
                'cta_style' => 'ghost',
                'motion_style' => 'precise',
                'preferred_order' => ['Hero', 'Services', 'Story', 'Contact'],
                'container' => ['max_width' => 'constrained', 'section_spacing' => 'generous'],
                'typography' => ['heading_scale' => 'moderate', 'body_scale' => 'normal', 'hierarchy' => 'technical'],
                'color_system' => ['primary' => '#0F172A', 'secondary' => '#334155', 'background' => '#F8FAFC', 'surface' => '#FFFFFF', 'accent' => '#0F172A'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],

            /* ------------------------------------------- Botanical Retail ------------------------------------------- */
            ['niche' => 'botanical_retail', 'personality' => 'organic-calm'] => [
                'concept' => 'Tactile Organic Curation & Calm Editorial Retail',
                'layout_style' => 'organic-editorial',
                'recommended_theme' => 'editorial-botanical',
                'hero_variant' => $hasHero ? 'split-editorial' : $this->noHeroVariant($niche, $personality),
                'offerings_variant' => 'editorial-cards',
                'story_variant' => 'founder-split',
                'gallery_variant' => 'bento-masonry',
                'cta_label' => 'Browse Collection',
                'cta_target' => '#products',
                'cta_style' => 'pill',
                'motion_style' => 'gentle',
                'preferred_order' => ['Hero', 'Product Showcase', 'Services', 'Story', 'Gallery', 'Contact'],
                'container' => ['max_width' => 'wide', 'section_spacing' => 'spacious'],
                'typography' => ['heading_scale' => 'large', 'body_scale' => 'relaxed', 'hierarchy' => 'classic'],
                'color_system' => ['primary' => '#2D5A3F', 'secondary' => '#435147', 'background' => '#F6F7F4', 'surface' => '#FFFFFF', 'accent' => '#21442F'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],

            /* ------------------------------------------- Default ------------------------------------------- */
            default => [
                'concept' => 'Editorial Grounded Business Presence',
                'layout_style' => 'editorial-classic',
                'recommended_theme' => $categoryKey === 'lodging' ? 'elegant-premium' : 'modern-minimal',
                'hero_variant' => 'split-editorial',
                'offerings_variant' => $categoryKey === 'dining' ? 'menu-grid' : 'editorial-cards',
                'story_variant' => 'founder-split',
                'gallery_variant' => 'clean-grid',
                'cta_label' => 'Contact Us',
                'cta_target' => '#contact',
                'cta_style' => 'solid',
                'motion_style' => 'restrained',
                'preferred_order' => $eligibleSections,
                'container' => ['max_width' => 'wide', 'section_spacing' => 'normal'],
                'typography' => ['heading_scale' => 'moderate', 'body_scale' => 'normal', 'hierarchy' => 'classic'],
                'color_system' => ['primary' => '#111827', 'secondary' => '#374151', 'background' => '#FFFFFF', 'surface' => '#F9FAFB', 'accent' => '#2563EB'],
                'responsive' => ['mobile_stack_images_first' => true, 'tablet_columns' => 2],
            ],
        };
    }

    /**
     * Build per-section composition instructions from the ordered section list.
     */
    protected function buildSectionCompositions(array $orderedSections, array $preset, bool $hasHero, int $galleryCount): array
    {
        $compositions = [];
        $heroUsed = false;

        foreach ($orderedSections as $idx => $sectionId) {
            $isHero = $sectionId === 'Hero';
            $isGallery = str_contains($sectionId, 'Gallery');
            $isOfferings = in_array($sectionId, ['Menu & Specialties', 'Offerings', 'Services', 'Accommodations', 'Product Showcase'], true);
            $isStory = $sectionId === 'Story';
            $isContact = $sectionId === 'Contact';

            if ($isHero) {
                $heroUsed = true;
                $compositions[] = [
                    'id' => 'Hero',
                    'variant' => $preset['hero_variant'],
                    'layout' => 'split',
                    'column_proportion' => $hasHero ? 'lg:col-span-7' : 'lg:col-span-10',
                    'alignment' => 'left',
                    'background' => $hasHero && $preset['hero_variant'] === 'full-bleed-overlay' ? 'none' : 'canvas',
                    'image_placement' => $hasHero ? 'right' : 'center',
                    'content_density' => 'normal',
                    'animation' => ['entrance' => 'fade', 'stagger' => true, 'delay_ms' => 0],
                    'emphasis' => 'high',
                ];
            } elseif ($isGallery && $galleryCount > 0) {
                $compositions[] = [
                    'id' => $sectionId,
                    'variant' => $preset['gallery_variant'],
                    'layout' => 'asymmetric',
                    'column_proportion' => 'lg:col-span-12',
                    'alignment' => 'left',
                    'background' => 'surface',
                    'image_placement' => 'center',
                    'content_density' => 'dense',
                    'animation' => ['entrance' => 'slide-up', 'stagger' => true, 'delay_ms' => 120],
                    'emphasis' => 'medium',
                ];
            } elseif ($isOfferings) {
                $compositions[] = [
                    'id' => $sectionId,
                    'variant' => $preset['offerings_variant'],
                    'layout' => 'split',
                    'column_proportion' => 'lg:col-span-8',
                    'alignment' => 'left',
                    'background' => 'canvas',
                    'image_placement' => 'right',
                    'content_density' => 'normal',
                    'animation' => ['entrance' => 'fade', 'stagger' => true, 'delay_ms' => 160],
                    'emphasis' => 'high',
                ];
            } elseif ($isStory) {
                $compositions[] = [
                    'id' => $sectionId,
                    'variant' => $preset['story_variant'],
                    'layout' => 'split',
                    'column_proportion' => 'lg:col-span-7',
                    'alignment' => 'left',
                    'background' => 'alt',
                    'image_placement' => 'right',
                    'content_density' => 'normal',
                    'animation' => ['entrance' => 'slide-up', 'stagger' => false, 'delay_ms' => 200],
                    'emphasis' => 'medium',
                ];
            } elseif ($isContact) {
                $compositions[] = [
                    'id' => $sectionId,
                    'variant' => 'contact',
                    'layout' => 'split',
                    'column_proportion' => 'lg:col-span-8',
                    'alignment' => 'left',
                    'background' => 'surface',
                    'image_placement' => 'right',
                    'content_density' => 'sparse',
                    'animation' => ['entrance' => 'fade', 'stagger' => true, 'delay_ms' => 240],
                    'emphasis' => 'high',
                ];
            } else {
                $compositions[] = [
                    'id' => $sectionId,
                    'variant' => 'default',
                    'layout' => 'stacked',
                    'column_proportion' => 'lg:col-span-10',
                    'alignment' => 'left',
                    'background' => 'canvas',
                    'image_placement' => 'center',
                    'content_density' => 'normal',
                    'animation' => ['entrance' => 'fade', 'stagger' => false, 'delay_ms' => 120],
                    'emphasis' => 'low',
                ];
            }
        }

        // Ensure Hero exists first if it's eligible but missing
        if (!$heroUsed && in_array('Hero', $orderedSections, true)) {
            array_unshift($compositions, [
                'id' => 'Hero',
                'variant' => $preset['hero_variant'],
                'layout' => 'split',
                'column_proportion' => $hasHero ? 'lg:col-span-7' : 'lg:col-span-10',
                'alignment' => 'left',
                'background' => 'canvas',
                'image_placement' => $hasHero ? 'right' : 'center',
                'content_density' => 'normal',
                'animation' => ['entrance' => 'fade', 'stagger' => true, 'delay_ms' => 0],
                'emphasis' => 'high',
            ]);
        }

        return $compositions;
    }

    /**
     * Determine an appropriate hero variant when no hero image is available.
     * Avoids defaulting every no-image business to 'centered-typographic'.
     * Visual businesses get split-editorial (full-width editorial typography);
     * technical businesses get minimal-b2b (structured info panel);
     * minimal/tech businesses stay centered-typographic (clean product clarity).
     */
    protected function noHeroVariant(string $niche, string $personality): string
    {
        $visual = in_array($niche, ['bakery_patisserie', 'interior_design', 'restaurant_dining', 'botanical_retail'], true);
        $minimalTech = in_array($personality, ['minimal-architectural', 'modern-product-led'], true);

        if ($visual) {
            return 'split-editorial';
        }
        if ($minimalTech) {
            return 'centered-typographic';
        }
        return 'minimal-b2b';
    }

    protected function motionConfig(string $style, string $personality): array    {
        return match ($style) {
            'restrained' => [
                'entrance_animation' => 'fade-in',
                'scroll_reveal' => true,
                'stagger_children' => false,
                'hover_lift' => false,
            ],
            'gentle' => [
                'entrance_animation' => 'slide-up',
                'scroll_reveal' => true,
                'stagger_children' => true,
                'hover_lift' => true,
            ],
            'precise' => [
                'entrance_animation' => 'fade-in',
                'scroll_reveal' => true,
                'stagger_children' => true,
                'hover_lift' => false,
            ],
            'elegant' => [
                'entrance_animation' => 'fade-in',
                'scroll_reveal' => true,
                'stagger_children' => true,
                'hover_lift' => true,
            ],
            'expressive' => [
                'entrance_animation' => 'slide-up',
                'scroll_reveal' => true,
                'stagger_children' => true,
                'hover_lift' => true,
            ],
            default => [
                'entrance_animation' => 'fade-in',
                'scroll_reveal' => true,
                'stagger_children' => true,
                'hover_lift' => true,
            ],
        };
    }

    protected function interactionConfig(string $niche, string $conversionGoal, bool $hasGallery): array
    {
        $navType = in_array($niche, ['interior_design', 'industrial_manufacturing'], true) ? 'minimal' : 'standard';
        return [
            'nav_type' => $navType,
            'sticky_nav' => true,
            'gallery_lightbox' => $hasGallery,
            'cta_style' => $conversionGoal === 'request_quote' ? 'sharp' : 'solid',
        ];
    }

    protected function imageTreatmentConfig(string $niche, bool $hasHero, bool $hasGallery): array
    {
        return match ($niche) {
            'bakery_patisserie', 'restaurant_dining' => [
                'hero_aspect_ratio' => '4:3',
                'hero_crop' => 'center',
                'gallery_aspect_ratio' => '4:3',
                'product_aspect_ratio' => '4:3',
            ],
            'interior_design' => [
                'hero_aspect_ratio' => '16:9',
                'hero_crop' => 'center',
                'gallery_aspect_ratio' => '3:2',
                'product_aspect_ratio' => '3:2',
            ],
            'industrial_manufacturing' => [
                'hero_aspect_ratio' => '16:9',
                'hero_crop' => 'center',
                'gallery_aspect_ratio' => '4:3',
                'product_aspect_ratio' => '4:3',
            ],
            default => [
                'hero_aspect_ratio' => '3:2',
                'hero_crop' => 'center',
                'gallery_aspect_ratio' => '4:3',
                'product_aspect_ratio' => '4:3',
            ],
        };
    }

    /**
     * Map a blueprint's recommended theme to initial project theme_settings.
     */
    public static function recommendedThemeSettings(array $blueprint): array
    {
        $themeId = $blueprint['recommended_theme'] ?? 'elegant-premium';

        return match ($themeId) {
            'warm-classic' => [
                'theme' => 'warm-classic',
                'color' => '#B45309',
                'font' => 'Playfair Display',
                'spacing' => 48,
            ],
            'modern-minimal' => [
                'theme' => 'modern-minimal',
                'color' => '#0F172A',
                'font' => 'Inter',
                'spacing' => 48,
            ],
            'bold-contemporary' => [
                'theme' => 'bold-contemporary',
                'color' => '#E2B357',
                'font' => 'Cinzel',
                'spacing' => 48,
            ],
            'editorial-botanical' => [
                'theme' => 'editorial-botanical',
                'color' => '#2D5A3F',
                'font' => 'Playfair Display',
                'spacing' => 48,
            ],
            'industrial-precision' => [
                'theme' => 'industrial-precision',
                'color' => '#C2410C',
                'font' => 'Inter',
                'spacing' => 44,
            ],
            'tech-clean' => [
                'theme' => 'tech-clean',
                'color' => '#2563EB',
                'font' => 'Plus Jakarta Sans',
                'spacing' => 48,
            ],
            default => [
                'theme' => 'elegant-premium',
                'color' => '#8B6F47',
                'font' => 'DM Serif Display',
                'spacing' => 48,
            ],
        };
    }

    /**
     * Call Gemini for creative direction only (separated from copy generation for reliability).
     */
    protected function requestAiBlueprint(array $profile, array $facts, array $eligibleSections): ?array
    {
        $themesList = implode(', ', DesignBlueprintSchema::THEMES);
        $heroList = implode(', ', DesignBlueprintSchema::HERO_VARIANTS);
        $offeringsList = implode(', ', DesignBlueprintSchema::OFFERINGS_VARIANTS);
        $storyList = implode(', ', DesignBlueprintSchema::STORY_VARIANTS);
        $galleryList = implode(', ', DesignBlueprintSchema::GALLERY_VARIANTS);
        $ctaStyles = implode(', ', DesignBlueprintSchema::CTA_STYLES);
        $containerWidths = implode(', ', DesignBlueprintSchema::CONTAINER_WIDTHS);
        $sectionSpacings = implode(', ', DesignBlueprintSchema::SECTION_SPACINGS);
        $headingScales = implode(', ', DesignBlueprintSchema::HEADING_SCALES);
        $bodyScales = implode(', ', DesignBlueprintSchema::BODY_SCALES);
        $typographyHierarchies = implode(', ', DesignBlueprintSchema::TYPOGRAPHY_HIERARCHIES);
        $heroAspectRatios = implode(', ', DesignBlueprintSchema::HERO_ASPECT_RATIOS);
        $imageCrops = implode(', ', DesignBlueprintSchema::IMAGE_CROPS);
        $galleryAspectRatios = implode(', ', DesignBlueprintSchema::GALLERY_ASPECT_RATIOS);
        $sectionLayouts = implode(', ', DesignBlueprintSchema::SECTION_LAYOUTS);
        $sectionAlignments = implode(', ', DesignBlueprintSchema::SECTION_ALIGNMENTS);
        $sectionBackgrounds = implode(', ', DesignBlueprintSchema::SECTION_BACKGROUNDS);
        $imagePlacements = implode(', ', DesignBlueprintSchema::IMAGE_PLACEMENTS);
        $contentDensities = implode(', ', DesignBlueprintSchema::CONTENT_DENSITIES);
        $animationEntrances = implode(', ', DesignBlueprintSchema::ANIMATION_ENTRANCES);
        $navTypes = implode(', ', DesignBlueprintSchema::NAV_TYPES);
        $entranceAnims = implode(', ', DesignBlueprintSchema::ENTRANCE_ANIMATIONS);

        $systemPrompt = <<<SYS
You are KREVIORA's Principal Web Creative Director.
Analyze the grounded BusinessProfile and design a cohesive, distinctive website for THIS specific business.
The output is a structured design blueprint — NOT arbitrary HTML/CSS/JS. The frontend renders it through secure, typed components.

RULES:
- Never invent business facts, awards, certifications, or sections not in eligible_sections.
- Choose a theme, typography, layout, and motion that genuinely fit the business personality, conversion goal, price positioning, and available imagery.
- Two businesses in the same category should look different when their personalities differ.
- If asset_profile.has_hero_image is false, prefer 'centered-typographic' or 'minimal-b2b' hero; do NOT choose 'full-bleed_overlay' or 'showcase-frame'.
- Do not repeat the same photograph across Hero, Offerings, and Gallery.
- Return ONLY raw JSON matching the requested schema. No markdown fences, no prose.
SYS;

        $payload = json_encode([
            'business_profile' => $profile,
            'eligible_sections' => $eligibleSections,
            'has_phone' => !empty($facts['phone']),
            'has_branches' => !empty($facts['branches']),
        ], JSON_PRETTY_PRINT);

        $userPrompt = <<<PROMPT
Design the optimal DesignBlueprint for this business:

{$payload}

Allowed vocabularies (use ONLY these values):
- recommended_theme: [{$themesList}]
- hero_variant: [{$heroList}]
- offerings_variant: [{$offeringsList}]
- story_variant: [{$storyList}]
- gallery_variant: [{$galleryList}]
- cta_strategy.style: [{$ctaStyles}]
- container.max_width: [{$containerWidths}]
- container.section_spacing: [{$sectionSpacings}]
- typography.heading_scale: [{$headingScales}]
- typography.body_scale: [{$bodyScales}]
- typography.hierarchy: [{$typographyHierarchies}]
- image_treatment.hero_aspect_ratio: [{$heroAspectRatios}]
- image_treatment.hero_crop: [{$imageCrops}]
- image_treatment.gallery_aspect_ratio: [{$galleryAspectRatios}]
- sections[].layout: [{$sectionLayouts}]
- sections[].alignment: [{$sectionAlignments}]
- sections[].background: [{$sectionBackgrounds}]
- sections[].image_placement: [{$imagePlacements}]
- sections[].content_density: [{$contentDensities}]
- sections[].animation.entrance: [{$animationEntrances}]
- interaction.nav_type: [{$navTypes}]
- motion.entrance_animation: [{$entranceAnims}]

Return JSON:
{
  "concept": "One-sentence creative direction summary for this business",
  "layout_style": "Short hyphenated style tag",
  "recommended_theme": "one of allowed themes",
  "hero_variant": "one of allowed hero_variants",
  "offerings_variant": "one of allowed offerings_variants",
  "story_variant": "one of allowed story_variants",
  "gallery_variant": "one of allowed gallery_variants",
  "cta_strategy": {
    "primary_label": "Action-oriented CTA label",
    "primary_target": "#contact or #products or #menu",
    "style": "one of allowed cta styles"
  },
  "section_order": ["ordered section ids from eligible_sections, Hero first if present"],
  "container": { "max_width": "wide", "section_spacing": "normal" },
  "typography": { "heading_scale": "large", "body_scale": "normal", "hierarchy": "classic" },
  "color_system": { "primary": "#hex", "secondary": "#hex", "background": "#hex", "surface": "#hex", "accent": "#hex" },
  "image_treatment": { "hero_aspect_ratio": "3:2", "hero_crop": "center", "gallery_aspect_ratio": "4:3", "product_aspect_ratio": "4:3" },
  "sections": [
    { "id": "Hero", "variant": "showcase-frame", "layout": "split", "column_proportion": "lg:col-span-7", "alignment": "left", "background": "canvas", "image_placement": "right", "content_density": "normal", "animation": { "entrance": "fade", "stagger": true, "delay_ms": 0 }, "emphasis": "high" }
  ],
  "motion": { "entrance_animation": "fade-in", "scroll_reveal": true, "stagger_children": true, "hover_lift": true },
  "interaction": { "nav_type": "standard", "sticky_nav": true, "gallery_lightbox": true, "cta_style": "solid" },
  "responsive": { "mobile_stack_images_first": true, "tablet_columns": 2 }
}

Choose section_order to match the business's primary conversion goal. A portfolio studio leads with Gallery; a manufacturer leads with Services; a bakery leads with Menu & Specialties.
PROMPT;

        return $this->gemini->generateStructuredContent($systemPrompt, $userPrompt);
    }

    /**
     * Ensure chosen visual variants are compatible with actual available imagery.
     */
    protected function applyAssetConstraints(array $blueprint, array $assetProfile, string $niche): array
    {
        $hasHero = (bool) ($assetProfile['has_hero_image'] ?? false);

        if (!$hasHero && in_array($blueprint['hero_variant'], ['full-bleed-overlay', 'showcase-frame'], true)) {
            $blueprint['hero_variant'] = $niche === 'industrial_manufacturing'
                ? 'minimal-b2b'
                : 'centered-typographic';
        }

        return $blueprint;
    }

    protected function orderEligibleSections(array $preferred, array $eligible): array
    {
        $ordered = [];
        foreach ($preferred as $section) {
            if (in_array($section, $eligible, true) && !in_array($section, $ordered, true)) {
                $ordered[] = $section;
            }
        }
        foreach ($eligible as $section) {
            if (!in_array($section, $ordered, true)) {
                $ordered[] = $section;
            }
        }

        return $ordered;
    }

    protected function inferNiche(string $textBlob, string $category): string
    {
        if (preg_match('/(bakery|patisserie|pastry|bread|cake|confection|boulangerie|sweet)/i', $textBlob)) {
            return 'bakery_patisserie';
        }
        if (preg_match('/(interior\s*design|architecture|architect|spatial|bespoke\s*living|decor\s*studio)/i', $textBlob)) {
            return 'interior_design';
        }
        if (preg_match('/(restaurant|bistro|fine\s*dining|cafe|coffee|pizzeria|eatery|grill|kitchen)/i', $textBlob)) {
            return 'restaurant_dining';
        }
        if (preg_match('/(manufactur|industrial|factory|machin|cnc|steel|fabricat|precision\s*part|engineer|oem|iso\s*9001|wholesale\s*supplier)/i', $textBlob)) {
            return 'industrial_manufacturing';
        }
        if (preg_match('/(software|saas|startup|cloud|ai\s*platform|api|developer|analytics|tech|app\b)/i', $textBlob)) {
            return 'tech_startup';
        }
        if (preg_match('/(botanical|florist|skincare|apothecary|organic|wellness|boutique)/i', $textBlob)) {
            return 'botanical_retail';
        }

        return strtolower(trim($category)) !== '' ? 'general_business' : 'general';
    }

    protected function inferPersonality(string $niche, string $textBlob): string
    {
        return match ($niche) {
            'bakery_patisserie' => $this->inferBakeryPersonality($textBlob),
            'interior_design' => 'editorial-luxury',
            'restaurant_dining' => str_contains($textBlob, 'fine') || str_contains($textBlob, 'tasting')
                ? 'intimate-refined'
                : 'hospitality-inviting',
            'industrial_manufacturing' => 'industrial-authoritative',
            'tech_startup' => 'modern-product-led',
            'botanical_retail' => 'organic-calm',
            default => 'clean-professional',
        };
    }

    /**
     * Infer bakery personality from description text so two bakeries with
     * different brands can produce distinctly different websites.
     */
    protected function inferBakeryPersonality(string $textBlob): string
    {
        if (preg_match('/(heritage|traditional|established|since|classic|timeless|old-fashioned|original)/i', $textBlob)) {
            return 'heritage-traditional';
        }
        if (preg_match('/(modern|trendy|contemporary|bold|instagram|aesthetic|designer|artistic)/i', $textBlob)) {
            return 'modern-trendy';
        }
        return 'artisanal-warm';
    }

    protected function inferConversionGoal(string $niche, array $facts): string
    {
        return match ($niche) {
            'bakery_patisserie' => 'order_or_visit',
            'interior_design' => 'book_consultation',
            'restaurant_dining' => 'reserve_or_dine',
            'industrial_manufacturing' => 'request_quote',
            'tech_startup' => 'start_or_demo',
            default => !empty($facts['phone']) ? 'contact_inquiry' : 'explore_offerings',
        };
    }

    protected function inferAudience(string $niche): string
    {
        return match ($niche) {
            'bakery_patisserie' => 'Local patrons, families, and event/wholesale buyers',
            'interior_design' => 'Discerning homeowners and commercial hospitality clients',
            'restaurant_dining' => 'Local diners, food enthusiasts, and group reservations',
            'industrial_manufacturing' => 'Procurement teams, engineers, and B2B buyers',
            'tech_startup' => 'Product teams, operators, and technical decision-makers',
            'botanical_retail' => 'Design-conscious retail shoppers',
            default => 'Local customers and prospective clients',
        };
    }

    protected function inferPricePositioning(string $textBlob): ?string
    {
        if (preg_match('/(luxury|bespoke|fine\s*dining|artisan|small-batch|tasting\s*menu|premium)/i', $textBlob)) {
            return 'premium';
        }
        if (preg_match('/(enterprise|b2b|wholesale|bulk|oem)/i', $textBlob)) {
            return 'b2b_commercial';
        }

        return null;
    }
}
