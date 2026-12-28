<?php

namespace App\Services;

class DesignBlueprintSchema
{
    public const THEMES = [
        'elegant-premium',
        'modern-minimal',
        'warm-classic',
        'bold-contemporary',
        'editorial-botanical',
        'industrial-precision',
        'tech-clean',
    ];

    public const HERO_VARIANTS = [
        'split-editorial',
        'full-bleed-overlay',
        'centered-typographic',
        'showcase-frame',
        'minimal-b2b',
    ];

    public const OFFERINGS_VARIANTS = [
        'menu-grid',
        'capability-rows',
        'editorial-cards',
        'spec-table',
    ];

    public const STORY_VARIANTS = [
        'founder-split',
        'timeline-stats',
        'editorial-pullquote',
    ];

    public const GALLERY_VARIANTS = [
        'bento-masonry',
        'filmstrip',
        'clean-grid',
    ];

    public const CTA_STYLES = [
        'solid',
        'pill',
        'sharp',
        'ghost',
    ];

    /* ---------------------------------------------------------------- */
    /*  Composition layer controlled vocabularies                       */
    /* ---------------------------------------------------------------- */

    public const CONTAINER_WIDTHS = ['constrained', 'wide', 'full-bleed'];
    public const SECTION_SPACINGS = ['compact', 'normal', 'spacious', 'generous'];

    public const HEADING_SCALES = ['moderate', 'large', 'monumental'];
    public const BODY_SCALES = ['compact', 'normal', 'relaxed'];
    public const TYPOGRAPHY_HIERARCHIES = ['editorial', 'technical', 'minimal', 'classic'];

    public const HERO_ASPECT_RATIOS = ['16:9', '3:2', '4:3', '2:1', 'full'];
    public const IMAGE_CROPS = ['center', 'top', 'bottom'];
    public const GALLERY_ASPECT_RATIOS = ['4:3', '3:2', '1:1', '16:9'];
    public const PRODUCT_ASPECT_RATIOS = ['4:3', '1:1', '3:4'];

    public const SECTION_LAYOUTS = ['split', 'stacked', 'asymmetric', 'full-bleed', 'layered'];
    public const SECTION_ALIGNMENTS = ['left', 'center', 'right'];
    public const SECTION_BACKGROUNDS = ['canvas', 'surface', 'alt', 'none'];
    public const IMAGE_PLACEMENTS = ['left', 'right', 'center', 'full', 'background'];
    public const CONTENT_DENSITIES = ['sparse', 'normal', 'dense'];
    public const ANIMATION_ENTRANCES = ['fade', 'slide-up', 'scale-up', 'none'];
    public const NAV_TYPES = ['standard', 'minimal', 'none'];
    public const ENTRANCE_ANIMATIONS = ['fade-in', 'slide-up', 'scale-up', 'none'];

    /**
     * Return a safe, backward-compatible default blueprint.
     */
    public static function defaultBlueprint(string $categoryKey = 'general', array $availableSections = []): array
    {
        $theme = match ($categoryKey) {
            'dining' => 'warm-classic',
            'retail' => 'editorial-botanical',
            'lodging' => 'elegant-premium',
            default => 'modern-minimal',
        };

        return [
            'concept' => 'Editorial Grounded Business Presence',
            'layout_style' => 'editorial-classic',
            'recommended_theme' => $theme,
            'hero_variant' => 'split-editorial',
            'offerings_variant' => $categoryKey === 'dining' ? 'menu-grid' : 'editorial-cards',
            'story_variant' => 'founder-split',
            'gallery_variant' => 'clean-grid',
            'cta_strategy' => [
                'primary_label' => 'Contact Us',
                'primary_target' => '#contact',
                'style' => 'solid',
            ],
            'section_order' => array_values(array_filter($availableSections, fn ($s) => is_string($s) && trim($s) !== '')),
            'container' => [
                'max_width' => 'wide',
                'section_spacing' => 'normal',
            ],
            'typography' => [
                'heading_scale' => 'moderate',
                'body_scale' => 'normal',
                'hierarchy' => 'classic',
            ],
            'color_system' => [
                'primary' => '#111827',
                'secondary' => '#374151',
                'background' => '#FFFFFF',
                'surface' => '#F9FAFB',
                'accent' => '#2563EB',
            ],
            'image_treatment' => [
                'hero_aspect_ratio' => '3:2',
                'hero_crop' => 'center',
                'gallery_aspect_ratio' => '4:3',
                'product_aspect_ratio' => '4:3',
            ],
            'sections' => [],
            'motion' => [
                'entrance_animation' => 'fade-in',
                'scroll_reveal' => true,
                'stagger_children' => true,
                'hover_lift' => true,
            ],
            'interaction' => [
                'nav_type' => 'standard',
                'sticky_nav' => true,
                'gallery_lightbox' => true,
                'cta_style' => 'solid',
            ],
            'responsive' => [
                'mobile_stack_images_first' => true,
                'tablet_columns' => 2,
            ],
        ];
    }

    /**
     * Validate and normalize a raw blueprint payload from AI or storage.
     * Invalid or missing fields are safely coerced to defaults without throwing.
     *
     * @return array{is_valid: bool, errors: list<string>, blueprint: array}
     */
    public static function validateAndNormalize(mixed $raw, string $categoryKey = 'general', array $availableSections = []): array
    {
        $defaults = self::defaultBlueprint($categoryKey, $availableSections);
        $errors = [];

        if (!is_array($raw)) {
            return [
                'is_valid' => false,
                'errors' => ['Blueprint payload is missing or not an array; using default blueprint.'],
                'blueprint' => $defaults,
            ];
        }

        $concept = is_string($raw['concept'] ?? null) && trim($raw['concept']) !== ''
            ? mb_substr(trim($raw['concept']), 0, 140)
            : $defaults['concept'];
        if (!isset($raw['concept']) || !is_string($raw['concept']) || trim($raw['concept']) === '') {
            $errors[] = 'Missing or empty blueprint concept.';
        }

        $layoutStyle = is_string($raw['layout_style'] ?? null) && trim($raw['layout_style']) !== ''
            ? mb_substr(trim($raw['layout_style']), 0, 60)
            : $defaults['layout_style'];

        $rawTheme = is_string($raw['recommended_theme'] ?? null) ? strtolower(trim($raw['recommended_theme'])) : '';
        if (!in_array($rawTheme, self::THEMES, true)) {
            if ($rawTheme !== '') {
                $errors[] = "Unsupported recommended_theme '{$rawTheme}'; coerced to '{$defaults['recommended_theme']}'.";
            }
            $rawTheme = $defaults['recommended_theme'];
        }

        $heroVariant = self::pickEnum($raw['hero_variant'] ?? null, self::HERO_VARIANTS, $defaults['hero_variant'], 'hero_variant', $errors);
        $offeringsVariant = self::pickEnum($raw['offerings_variant'] ?? null, self::OFFERINGS_VARIANTS, $defaults['offerings_variant'], 'offerings_variant', $errors);
        $storyVariant = self::pickEnum($raw['story_variant'] ?? null, self::STORY_VARIANTS, $defaults['story_variant'], 'story_variant', $errors);
        $galleryVariant = self::pickEnum($raw['gallery_variant'] ?? null, self::GALLERY_VARIANTS, $defaults['gallery_variant'], 'gallery_variant', $errors);

        $rawCta = is_array($raw['cta_strategy'] ?? null) ? $raw['cta_strategy'] : [];
        $ctaLabel = is_string($rawCta['primary_label'] ?? null) && trim($rawCta['primary_label']) !== ''
            ? mb_substr(trim($rawCta['primary_label']), 0, 48)
            : $defaults['cta_strategy']['primary_label'];
        $ctaTarget = is_string($rawCta['primary_target'] ?? null) && str_starts_with(trim($rawCta['primary_target']), '#')
            ? trim($rawCta['primary_target'])
            : $defaults['cta_strategy']['primary_target'];
        $ctaStyle = self::pickEnum($rawCta['style'] ?? null, self::CTA_STYLES, $defaults['cta_strategy']['style'], 'cta_strategy.style', $errors);

        $sectionOrder = $defaults['section_order'];
        if (isset($raw['section_order']) && is_array($raw['section_order'])) {
            $filtered = array_values(array_unique(array_filter(
                $raw['section_order'],
                fn ($s) => is_string($s) && trim($s) !== '' && (empty($availableSections) || in_array($s, $availableSections, true))
            )));
            if (!empty($filtered)) {
                if (in_array('Hero', $availableSections, true) && !in_array('Hero', $filtered, true)) {
                    array_unshift($filtered, 'Hero');
                }
                foreach ($availableSections as $eligible) {
                    if (!in_array($eligible, $filtered, true)) {
                        $filtered[] = $eligible;
                    }
                }
                $sectionOrder = $filtered;
            }
        }

        $container = self::validateContainer($raw['container'] ?? null, $defaults['container'], $errors);
        $typography = self::validateTypography($raw['typography'] ?? null, $defaults['typography'], $errors);
        $colorSystem = self::validateColorSystem($raw['color_system'] ?? null, $defaults['color_system'], $errors);
        $imageTreatment = self::validateImageTreatment($raw['image_treatment'] ?? null, $defaults['image_treatment'], $errors);
        $sections = self::validateSections($raw['sections'] ?? null, $defaults['sections'], $errors);
        $motion = self::validateMotion($raw['motion'] ?? null, $defaults['motion'], $errors);
        $interaction = self::validateInteraction($raw['interaction'] ?? null, $defaults['interaction'], $errors);
        $responsive = self::validateResponsive($raw['responsive'] ?? null, $defaults['responsive'], $errors);

        return [
            'is_valid' => empty($errors),
            'errors' => $errors,
            'blueprint' => [
                'concept' => $concept,
                'layout_style' => $layoutStyle,
                'recommended_theme' => $rawTheme,
                'hero_variant' => $heroVariant,
                'offerings_variant' => $offeringsVariant,
                'story_variant' => $storyVariant,
                'gallery_variant' => $galleryVariant,
                'cta_strategy' => [
                    'primary_label' => $ctaLabel,
                    'primary_target' => $ctaTarget,
                    'style' => $ctaStyle,
                ],
                'section_order' => $sectionOrder,
                'container' => $container,
                'typography' => $typography,
                'color_system' => $colorSystem,
                'image_treatment' => $imageTreatment,
                'sections' => $sections,
                'motion' => $motion,
                'interaction' => $interaction,
                'responsive' => $responsive,
            ],
        ];
    }

    /* ---------------------------------------------------------------- */
    /*  Composition validators                                          */
    /* ---------------------------------------------------------------- */

    protected static function validateContainer(?array $raw, array $defaults, array &$errors): array
    {
        if (!is_array($raw)) {
            return $defaults;
        }
        return [
            'max_width' => self::pickEnum($raw['max_width'] ?? null, self::CONTAINER_WIDTHS, $defaults['max_width'], 'container.max_width', $errors),
            'section_spacing' => self::pickEnum($raw['section_spacing'] ?? null, self::SECTION_SPACINGS, $defaults['section_spacing'], 'container.section_spacing', $errors),
        ];
    }

    protected static function validateTypography(?array $raw, array $defaults, array &$errors): array
    {
        if (!is_array($raw)) {
            return $defaults;
        }
        return [
            'heading_scale' => self::pickEnum($raw['heading_scale'] ?? null, self::HEADING_SCALES, $defaults['heading_scale'], 'typography.heading_scale', $errors),
            'body_scale' => self::pickEnum($raw['body_scale'] ?? null, self::BODY_SCALES, $defaults['body_scale'], 'typography.body_scale', $errors),
            'hierarchy' => self::pickEnum($raw['hierarchy'] ?? null, self::TYPOGRAPHY_HIERARCHIES, $defaults['hierarchy'], 'typography.hierarchy', $errors),
        ];
    }

    protected static function validateColorSystem(?array $raw, array $defaults, array &$errors): array
    {
        if (!is_array($raw)) {
            return $defaults;
        }
        $sanitize = function (?string $value, string $fallback) use (&$errors): string {
            if (!is_string($value) || !preg_match('/^#[0-9A-Fa-f]{3,8}$/', $value)) {
                if ($value !== null && $value !== '') {
                    $errors[] = "Invalid hex color; coerced to '{$fallback}'.";
                }
                return $fallback;
            }
            return $value;
        };
        return [
            'primary' => $sanitize($raw['primary'] ?? null, $defaults['primary']),
            'secondary' => $sanitize($raw['secondary'] ?? null, $defaults['secondary']),
            'background' => $sanitize($raw['background'] ?? null, $defaults['background']),
            'surface' => $sanitize($raw['surface'] ?? null, $defaults['surface']),
            'accent' => $sanitize($raw['accent'] ?? null, $defaults['accent']),
        ];
    }

    protected static function validateImageTreatment(?array $raw, array $defaults, array &$errors): array
    {
        if (!is_array($raw)) {
            return $defaults;
        }
        return [
            'hero_aspect_ratio' => self::pickEnum($raw['hero_aspect_ratio'] ?? null, self::HERO_ASPECT_RATIOS, $defaults['hero_aspect_ratio'], 'image_treatment.hero_aspect_ratio', $errors),
            'hero_crop' => self::pickEnum($raw['hero_crop'] ?? null, self::IMAGE_CROPS, $defaults['hero_crop'], 'image_treatment.hero_crop', $errors),
            'gallery_aspect_ratio' => self::pickEnum($raw['gallery_aspect_ratio'] ?? null, self::GALLERY_ASPECT_RATIOS, $defaults['gallery_aspect_ratio'], 'image_treatment.gallery_aspect_ratio', $errors),
            'product_aspect_ratio' => self::pickEnum($raw['product_aspect_ratio'] ?? null, self::PRODUCT_ASPECT_RATIOS, $defaults['product_aspect_ratio'], 'image_treatment.product_aspect_ratio', $errors),
        ];
    }

    protected static function validateSections(?array $raw, array $defaults, array &$errors): array
    {
        if (!is_array($raw)) {
            return $defaults;
        }
        $cleaned = [];
        foreach ($raw as $idx => $item) {
            if (!is_array($item)) {
                continue;
            }
            $cleaned[] = [
                'id' => is_string($item['id'] ?? null) && trim($item['id']) !== '' ? mb_substr(trim($item['id']), 0, 40) : ('section-' . ($idx + 1)),
                'variant' => is_string($item['variant'] ?? null) && trim($item['variant']) !== '' ? mb_substr(trim($item['variant']), 0, 40) : 'default',
                'layout' => self::pickEnum($item['layout'] ?? null, self::SECTION_LAYOUTS, 'split', "sections.{$idx}.layout", $errors),
                'column_proportion' => is_string($item['column_proportion'] ?? null) && trim($item['column_proportion']) !== ''
                    ? mb_substr(trim($item['column_proportion']), 0, 40)
                    : 'lg:col-span-8',
                'alignment' => self::pickEnum($item['alignment'] ?? null, self::SECTION_ALIGNMENTS, 'left', "sections.{$idx}.alignment", $errors),
                'background' => self::pickEnum($item['background'] ?? null, self::SECTION_BACKGROUNDS, 'canvas', "sections.{$idx}.background", $errors),
                'image_placement' => self::pickEnum($item['image_placement'] ?? null, self::IMAGE_PLACEMENTS, 'center', "sections.{$idx}.image_placement", $errors),
                'content_density' => self::pickEnum($item['content_density'] ?? null, self::CONTENT_DENSITIES, 'normal', "sections.{$idx}.content_density", $errors),
                'animation' => self::validateSectionAnimation($item['animation'] ?? null, $errors, $idx),
                'emphasis' => self::pickEnum($item['emphasis'] ?? null, ['high', 'medium', 'low'], 'medium', "sections.{$idx}.emphasis", $errors),
            ];
        }
        return empty($cleaned) ? $defaults : $cleaned;
    }

    protected static function validateSectionAnimation(?array $raw, array &$errors, int $idx): array
    {
        if (!is_array($raw)) {
            return ['entrance' => 'fade', 'stagger' => true, 'delay_ms' => 80];
        }
        $delay = is_numeric($raw['delay_ms'] ?? null)
            ? max(0, min(1200, (float) $raw['delay_ms']))
            : 80;
        return [
            'entrance' => self::pickEnum($raw['entrance'] ?? null, self::ANIMATION_ENTRANCES, 'fade', "sections.{$idx}.animation.entrance", $errors),
            'stagger' => is_bool($raw['stagger'] ?? null) ? $raw['stagger'] : true,
            'delay_ms' => $delay,
        ];
    }

    protected static function validateMotion(?array $raw, array $defaults, array &$errors): array
    {
        if (!is_array($raw)) {
            return $defaults;
        }
        return [
            'entrance_animation' => self::pickEnum($raw['entrance_animation'] ?? null, self::ENTRANCE_ANIMATIONS, $defaults['entrance_animation'], 'motion.entrance_animation', $errors),
            'scroll_reveal' => is_bool($raw['scroll_reveal'] ?? null) ? $raw['scroll_reveal'] : $defaults['scroll_reveal'],
            'stagger_children' => is_bool($raw['stagger_children'] ?? null) ? $raw['stagger_children'] : $defaults['stagger_children'],
            'hover_lift' => is_bool($raw['hover_lift'] ?? null) ? $raw['hover_lift'] : $defaults['hover_lift'],
        ];
    }

    protected static function validateInteraction(?array $raw, array $defaults, array &$errors): array
    {
        if (!is_array($raw)) {
            return $defaults;
        }
        return [
            'nav_type' => self::pickEnum($raw['nav_type'] ?? null, self::NAV_TYPES, $defaults['nav_type'], 'interaction.nav_type', $errors),
            'sticky_nav' => is_bool($raw['sticky_nav'] ?? null) ? $raw['sticky_nav'] : $defaults['sticky_nav'],
            'gallery_lightbox' => is_bool($raw['gallery_lightbox'] ?? null) ? $raw['gallery_lightbox'] : $defaults['gallery_lightbox'],
            'cta_style' => self::pickEnum($raw['cta_style'] ?? null, self::CTA_STYLES, $defaults['cta_style'], 'interaction.cta_style', $errors),
        ];
    }

    protected static function validateResponsive(?array $raw, array $defaults, array &$errors): array
    {
        if (!is_array($raw)) {
            return $defaults;
        }
        $tabletColumns = is_numeric($raw['tablet_columns'] ?? null)
            ? max(1, min(4, (int) $raw['tablet_columns']))
            : $defaults['tablet_columns'];
        return [
            'mobile_stack_images_first' => is_bool($raw['mobile_stack_images_first'] ?? null)
                ? $raw['mobile_stack_images_first']
                : $defaults['mobile_stack_images_first'],
            'tablet_columns' => $tabletColumns,
        ];
    }

    /**
     * Determine if the business owner has explicitly customized theme settings.
     */
    public static function isOwnerCustomized(?array $themeSettings): bool
    {
        if (!is_array($themeSettings)) {
            return false;
        }

        return !empty($themeSettings['user_customized']);
    }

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

    private static function pickEnum(mixed $value, array $allowed, string $fallback, string $field, array &$errors): string
    {
        if (is_string($value) && in_array($value, $allowed, true)) {
            return $value;
        }

        if ($value !== null && $value !== '') {
            $errors[] = "Invalid {$field}; coerced to '{$fallback}'.";
        }

        return $fallback;
    }
}
