<?php

namespace App\Services;

use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Models\BusinessProject;

/**
 * Structured Business Intelligence Foundation (Screen 04).
 *
 * Unifies:
 *  - BusinessProfile with explicit provenance & verification status
 *  - Asset Intelligence inventory (exact SHA-256 hash duplicates only; never perceptual)
 *  - External Research integration boundary (read-only contract; never claims live search)
 *  - Design Intelligence handoff for CreativeDirectionService & controlled renderer
 */
class BusinessIntelligenceService
{
    public const PROVENANCE_OWNER = 'owner_confirmed';
    public const PROVENANCE_FILE = 'uploaded_file';
    public const PROVENANCE_EXTERNAL = 'external_research';
    public const PROVENANCE_AI_INFERRED = 'ai_inferred';

    /**
     * Classify the provenance of a single BusinessFact honestly.
     */
    public function classifyProvenance(BusinessFact $fact): string
    {
        $source = strtolower((string) $fact->source_label);
        $evidence = $fact->relationLoaded('evidence') ? $fact->evidence : null;

        if ($evidence) {
            if ($evidence->file_type === 'url') {
                return self::PROVENANCE_EXTERNAL;
            }
            if (in_array($evidence->file_type, ['pdf', 'image', 'document'], true)) {
                return self::PROVENANCE_FILE;
            }
        }

        if (str_contains($source, 'document:') || str_contains($source, '.pdf') || str_contains($source, 'uploaded')) {
            return self::PROVENANCE_FILE;
        }
        if (str_contains($source, 'http://') || str_contains($source, 'https://') || str_contains($source, 'external')) {
            return self::PROVENANCE_EXTERNAL;
        }
        if (str_contains($source, 'ai') || str_contains($source, 'inferred') || str_contains($source, 'disambiguation')) {
            return self::PROVENANCE_AI_INFERRED;
        }

        return self::PROVENANCE_OWNER;
    }

    /**
     * Build the structured, provenance-aware BusinessProfile contract.
     */
    public function buildStructuredProfile(BusinessProject $project): array
    {
        $facts = $project->relationLoaded('facts')
            ? $project->facts
            : $project->facts()->with('evidence')->get();

        $profileData = is_array($project->profile_data) ? $project->profile_data : [];
        $themeSettings = is_array($project->theme_settings) ? $project->theme_settings : [];

        $pickFacts = function (array $keys, ?array $types = null) use ($facts) {
            return $facts->filter(function (BusinessFact $f) use ($keys, $types) {
                if (in_array($f->fact_key, $keys, true)) {
                    return true;
                }
                if ($types && in_array($f->fact_type, $types, true)) {
                    return true;
                }
                return false;
            })->map(fn (BusinessFact $f) => [
                'id' => $f->id,
                'key' => $f->fact_key,
                'value' => $f->fact_value,
                'status' => $f->status,
                'provenance' => $this->classifyProvenance($f),
                'source_label' => $f->source_label,
                'user_confirmed' => (bool) $f->user_confirmed,
            ])->values()->all();
        };

        $pricingFacts = $facts->filter(function (BusinessFact $f) {
            return $f->fact_type === 'pricing'
                || str_contains(strtolower($f->fact_key), 'price')
                || str_contains(strtolower($f->fact_key), 'pricing');
        })->map(fn (BusinessFact $f) => [
            'id' => $f->id,
            'key' => $f->fact_key,
            'value' => $f->fact_value,
            'status' => $f->status,
            'provenance' => $this->classifyProvenance($f),
            'source_label' => $f->source_label,
        ])->values()->all();

        $links = is_array($project->links) ? array_values(array_filter($project->links)) : [];

        return [
            'identity' => [
                'name' => $project->name,
                'city' => $project->city,
                'category' => $project->category,
                'founded_year' => $profileData['identity']['founded_year'] ?? null,
                'facts' => $pickFacts(['name', 'category', 'founded_year', 'identity_disambiguation']),
            ],
            'description_and_differentiators' => [
                'description' => $project->description ?? ($profileData['identity']['description'] ?? null),
                'facilities' => $profileData['operations']['facilities'] ?? [],
                'facts' => $pickFacts(['description', 'tagline', 'differentiator', 'facilities'], ['description']),
            ],
            'products_and_services' => [
                'manual_items' => $profileData['products_services'] ?? [],
                'facts' => $pickFacts(['services', 'offerings'], ['service', 'product']),
            ],
            'pricing' => [
                'verified_items' => $pricingFacts,
                'has_verified_pricing' => collect($pricingFacts)->where('status', 'confirmed')->isNotEmpty(),
            ],
            'contact_and_locations' => [
                'phone' => $project->phone ?? ($profileData['contact']['phone'] ?? null),
                'whatsapp' => $profileData['contact']['whatsapp'] ?? null,
                'email' => $profileData['contact']['email'] ?? null,
                'address' => $project->address ?? ($profileData['location']['address'] ?? null),
                'city' => $project->city,
                'state' => $profileData['location']['state'] ?? null,
                'pincode' => $profileData['location']['pincode'] ?? null,
                'service_areas' => $profileData['location']['service_areas'] ?? null,
                'facts' => $pickFacts(['phone', 'whatsapp', 'email', 'address', 'city', 'service_areas'], ['contact', 'location']),
            ],
            'business_hours' => [
                'schedule' => $project->sections_data['operating_hours'] ?? ($profileData['operations']['hours'] ?? null),
                'delivery_available' => (bool) ($profileData['operations']['delivery_available'] ?? false),
                'booking_available' => (bool) ($profileData['operations']['booking_available'] ?? false),
                'payment_methods' => $profileData['operations']['payment_methods'] ?? [],
                'facts' => $pickFacts(['operating_hours', 'hours', 'weekend_hours'], ['schedule']),
            ],
            'target_audience' => $profileData['objectives']['target_audience'] ?? null,
            'brand_preferences' => [
                'preferred_theme' => $themeSettings['theme'] ?? ($profileData['brand']['preferred_theme'] ?? 'elegant-premium'),
                'preferred_colors' => $profileData['brand']['preferred_colors'] ?? null,
                'tone' => $profileData['brand_style']['tone'] ?? null,
                'user_customized' => (bool) ($themeSettings['user_customized'] ?? false),
            ],
            'links' => $links,
            'objectives' => $profileData['objectives'] ?? [],
        ];
    }

    /**
     * Build the Asset Intelligence inventory with exact SHA-256 duplicate grouping.
     * Note: Duplicate detection is strictly exact-hash based (NOT perceptual).
     */
    public function buildAssetInventory(BusinessProject $project): array
    {
        $evidences = $project->relationLoaded('evidences')
            ? $project->evidences
            : $project->evidences()->get();

        $sectionsData = is_array($project->sections_data) ? $project->sections_data : [];
        $sectionsJson = json_encode($sectionsData) ?: '';

        $hashCounts = [];
        foreach ($evidences as $ev) {
            $sha = $ev->metadata['sha256'] ?? null;
            if ($sha && is_string($sha)) {
                $hashCounts[$sha] = ($hashCounts[$sha] ?? 0) + 1;
            }
        }

        $items = $evidences->map(function (BusinessEvidence $ev) use ($hashCounts, $sectionsJson) {
            $meta = is_array($ev->metadata) ? $ev->metadata : [];
            $sha = $meta['sha256'] ?? null;
            $width = isset($meta['width']) ? (int) $meta['width'] : null;
            $height = isset($meta['height']) ? (int) $meta['height'] : null;
            $category = $meta['category'] ?? ($ev->file_type === 'image' ? 'other_or_unknown' : $ev->file_type);
            $isUsable = $ev->status !== 'corrupted_image'
                && $ev->status !== 'failed'
                && ($meta['is_usable'] ?? true);

            $suitability = $this->inferSectionSuitability($ev->file_type, $category, $width, $height, (bool) $isUsable);

            $assignedSections = [];
            if ($ev->file_type === 'image' && str_contains($sectionsJson, "/assets/{$ev->id}")) {
                $assignedSections[] = 'public_site';
            }

            return [
                'asset_id' => "ev_{$ev->id}",
                'evidence_id' => $ev->id,
                'file_name' => $ev->file_name,
                'file_type' => $ev->file_type,
                'mime_type' => $ev->mime_type,
                'file_size' => $ev->file_size,
                'sha256' => $sha,
                'exact_duplicate' => $sha ? (($hashCounts[$sha] ?? 0) > 1) : false,
                'duplicate_method' => 'exact_sha256',
                'dimensions' => ($width && $height) ? ['width' => $width, 'height' => $height] : null,
                'quality_score' => isset($meta['quality_score']) ? (float) $meta['quality_score'] : null,
                'is_usable' => (bool) $isUsable,
                'status' => $ev->status,
                'classification' => [
                    'category' => $category,
                    'sub_category' => $meta['sub_category'] ?? null,
                    'label' => $meta['label'] ?? null,
                    'tags' => is_array($meta['tags'] ?? null) ? $meta['tags'] : [],
                ],
                'source' => [
                    'origin' => $ev->file_type === 'url'
                        ? 'external_url'
                        : (!empty($meta['parent_evidence_id']) ? 'pdf_extracted_page' : 'uploaded_file'),
                    'parent_evidence_id' => $meta['parent_evidence_id'] ?? null,
                    'page_number' => $meta['page_number'] ?? null,
                ],
                'section_suitability' => $suitability,
                'usage_history' => $assignedSections,
            ];
        })->values()->all();

        $duplicateCount = collect($items)->where('exact_duplicate', true)->count();
        $lowQualityCount = collect($items)->where('is_usable', false)->count();

        return [
            'duplicate_detection_method' => 'exact_sha256',
            'perceptual_dedupe_enabled' => false,
            'total_assets' => count($items),
            'exact_duplicate_count' => $duplicateCount,
            'low_quality_or_unusable_count' => $lowQualityCount,
            'items' => $items,
        ];
    }

    /**
     * Build the structured Business Research integration boundary.
     * Clearly reports live_search_enabled = false until a real provider is configured.
     */
    public function buildResearchBoundary(BusinessProject $project): array
    {
        $evidences = $project->relationLoaded('evidences')
            ? $project->evidences
            : $project->evidences()->get();
        $facts = $project->relationLoaded('facts')
            ? $project->facts
            : $project->facts()->get();

        $sources = $evidences->where('file_type', 'url')->map(function (BusinessEvidence $ev) use ($facts) {
            $linkedFacts = $facts->where('business_evidence_id', $ev->id);
            $meta = is_array($ev->metadata) ? $ev->metadata : [];

            return [
                'evidence_id' => $ev->id,
                'source_url' => $ev->source_url,
                'source_type' => 'public_webpage',
                'retrieved_at' => $ev->created_at?->toIso8601String(),
                'status' => $ev->status,
                'extracted_facts_count' => $linkedFacts->count(),
                'conflict_count' => $linkedFacts->where('status', 'conflicting')->count(),
                'reliability' => $ev->status === 'processed' ? 'medium_unverified' : 'unavailable',
                'verification_status' => $linkedFacts->where('status', 'confirmed')->isNotEmpty()
                    ? 'partially_confirmed'
                    : ($ev->status === 'processed' ? 'needs_owner_review' : 'failed'),
                'title' => $meta['title'] ?? $ev->file_name,
            ];
        })->values()->all();

        return [
            'live_search_enabled' => false,
            'provider_status' => 'boundary_ready_not_connected',
            'protection_policy' => [
                'ssrf_validation' => true,
                'redirect_validation' => true,
                'prompt_injection_envelope' => true,
                'never_overwrites_owner_confirmed' => true,
            ],
            'sources' => $sources,
        ];
    }

    /**
     * Build the clean Design Intelligence handoff payload for CreativeDirectionService.
     */
    public function buildDesignIntelligenceHandoff(BusinessProject $project, array $missingAnalysis = []): array
    {
        $facts = $project->relationLoaded('facts')
            ? $project->facts
            : $project->facts()->with('evidence')->get();

        $verifiedFacts = $facts->where('status', 'confirmed')->map(fn (BusinessFact $f) => [
            'id' => $f->id,
            'type' => $f->fact_type,
            'key' => $f->fact_key,
            'value' => $f->fact_value,
            'provenance' => $this->classifyProvenance($f),
            'source_label' => $f->source_label,
        ])->values()->all();

        $unresolvedConflicts = $facts->where('status', 'conflicting')->map(fn (BusinessFact $f) => [
            'id' => $f->id,
            'key' => $f->fact_key,
            'value' => $f->fact_value,
            'source_label' => $f->source_label,
            'explanation' => $f->conflict_explanation,
        ])->values()->all();

        $profile = $this->buildStructuredProfile($project);
        $assets = $this->buildAssetInventory($project);

        return [
            'contract_version' => '1.0',
            'project_id' => $project->id,
            'business_profile' => $profile,
            'verified_facts' => $verifiedFacts,
            'missing_information' => $missingAnalysis['missing_fields'] ?? [],
            'unresolved_conflicts' => $unresolvedConflicts,
            'assets_summary' => [
                'total_assets' => $assets['total_assets'],
                'usable_images' => collect($assets['items'])
                    ->where('file_type', 'image')
                    ->where('is_usable', true)
                    ->count(),
                'exact_duplicate_count' => $assets['exact_duplicate_count'],
                'low_quality_or_unusable_count' => $assets['low_quality_or_unusable_count'],
            ],
            'goals_and_audience' => [
                'objectives' => $profile['objectives'],
                'target_audience' => $profile['target_audience'],
            ],
            'brand_preferences' => $profile['brand_preferences'],
            'rendering_mode' => 'structured_blueprint_controlled_renderer',
        ];
    }

    protected function inferSectionSuitability(
        string $fileType,
        string $category,
        ?int $width,
        ?int $height,
        bool $isUsable
    ): array {
        if (!$isUsable) {
            return [];
        }
        if ($fileType === 'pdf' || $fileType === 'url' || $fileType === 'document') {
            return ['fact_extraction_only'];
        }

        $cat = strtolower($category);
        if (str_contains($cat, 'logo')) {
            return ['header_logo', 'footer_logo'];
        }
        if (str_contains($cat, 'founder') || str_contains($cat, 'team') || str_contains($cat, 'portrait')) {
            return ['story_founder'];
        }
        if (str_contains($cat, 'product') || str_contains($cat, 'food') || str_contains($cat, 'menu')) {
            return ['offerings', 'gallery'];
        }
        if ($width && $height && $width >= $height && $width >= 800) {
            return ['hero', 'gallery'];
        }

        return ['gallery'];
    }
}
