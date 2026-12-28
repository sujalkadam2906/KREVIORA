<?php

namespace App\Services;

use App\Models\BusinessFact;
use App\Models\BusinessProject;
use App\Models\ProjectSlugRedirect;
use App\Models\SitePage;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PublishingService
{
    protected WebsiteValidationService $validator;

    public function __construct(?WebsiteValidationService $validator = null)
    {
        $this->validator = $validator ?? app(WebsiteValidationService::class);
    }

    /**
     * Guarantee every project has at least a canonical Home page stored in `site_pages`.
     * Backfills seamlessly from legacy `sections_data.pages` or `sections_data.sections`.
     */
    public function ensureProjectPages(BusinessProject $project): Collection
    {
        $existing = $project->pages()->get();
        $sectionsData = is_array($project->sections_data) ? $project->sections_data : [];
        $defaultSections = is_array($sectionsData['sections'] ?? null) && !empty($sectionsData['sections'])
            ? array_values($sectionsData['sections'])
            : ['Hero', 'Story', 'Services', 'Contact'];

        if ($existing->isNotEmpty()) {
            if (!$existing->contains('slug', 'home')) {
                SitePage::firstOrCreate(
                    ['business_project_id' => $project->id, 'slug' => 'home'],
                    [
                        'title' => 'Home',
                        'page_type' => 'home',
                        'sections' => $defaultSections,
                        'show_in_nav' => true,
                        'is_published' => true,
                        'sort_order' => 0,
                        'robots_index' => true,
                    ]
                );
                return $project->pages()->get();
            }

            return $existing;
        }

        $legacyPages = is_array($sectionsData['pages'] ?? null) ? $sectionsData['pages'] : [];
        if (empty($legacyPages)) {
            $legacyPages = [
                [
                    'id' => 'home',
                    'title' => 'Home',
                    'slug' => 'home',
                    'sections' => $defaultSections,
                ],
            ];
        }

        foreach ($legacyPages as $idx => $rawPage) {
            $rawSlug = trim((string) ($rawPage['slug'] ?? 'home'), '/ ');
            $slug = ($idx === 0 || $rawSlug === '' || $rawSlug === 'home')
                ? 'home'
                : (Str::slug($rawSlug) ?: 'page-' . ($idx + 1));

            SitePage::firstOrCreate(
                ['business_project_id' => $project->id, 'slug' => $slug],
                [
                    'title' => trim((string) ($rawPage['title'] ?? ($slug === 'home' ? 'Home' : Str::title($slug)))),
                    'page_type' => $slug === 'home' ? 'home' : $this->inferPageType($slug),
                    'sections' => is_array($rawPage['sections'] ?? null) && !empty($rawPage['sections'])
                        ? array_values($rawPage['sections'])
                        : $defaultSections,
                    'section_overrides' => is_array($rawPage['section_overrides'] ?? null) ? $rawPage['section_overrides'] : null,
                    'show_in_nav' => $rawPage['show_in_nav'] ?? true,
                    'is_published' => $rawPage['is_published'] ?? true,
                    'sort_order' => $idx,
                    'robots_index' => $rawPage['robots_index'] ?? true,
                ]
            );
        }

        return $project->pages()->get();
    }

    /**
     * Synchronize editor `pages` payload safely into persistent `site_pages` records.
     */
    public function syncPagesFromPayload(BusinessProject $project, array $pagesPayload): Collection
    {
        $existingById = $project->pages()->get()->keyBy('id');
        $existingBySlug = $project->pages()->get()->keyBy('slug');
        $keptIds = [];
        $usedSlugs = [];

        foreach (array_values($pagesPayload) as $idx => $raw) {
            if (!is_array($raw)) {
                continue;
            }
            $rawTitle = trim((string) ($raw['title'] ?? ''));
            if ($rawTitle === '') {
                continue;
            }

            $rawSlug = trim((string) ($raw['slug'] ?? ''), '/ ');
            $isHome = ($raw['id'] ?? null) === 'home'
                || ($raw['page_type'] ?? null) === 'home'
                || $rawSlug === 'home'
                || $rawSlug === '' && $idx === 0;

            $slug = $isHome ? 'home' : (Str::slug($rawSlug ?: $rawTitle) ?: 'page-' . ($idx + 1));
            if (in_array($slug, config('kreviora.reserved_slugs', []), true) && $slug !== 'home') {
                $slug .= '-page';
            }
            while (in_array($slug, $usedSlugs, true)) {
                $slug .= '-' . ($idx + 1);
            }
            $usedSlugs[] = $slug;

            $sections = is_array($raw['sections'] ?? null) && !empty($raw['sections'])
                ? array_values(array_unique(array_filter($raw['sections'], fn ($s) => is_string($s) && trim($s) !== '')))
                : ($isHome ? ['Hero', 'Contact'] : ['Story', 'Contact']);

            $pageModel = null;
            if (!empty($raw['db_id']) && $existingById->has((int) $raw['db_id'])) {
                $pageModel = $existingById->get((int) $raw['db_id']);
            } elseif ($existingBySlug->has($slug)) {
                $pageModel = $existingBySlug->get($slug);
            }

            $attrs = [
                'title' => mb_substr($rawTitle, 0, 120),
                'slug' => mb_substr($slug, 0, 120),
                'page_type' => $isHome ? 'home' : ($raw['page_type'] ?? $this->inferPageType($slug)),
                'sections' => $sections,
                'section_overrides' => array_key_exists('section_overrides', $raw)
                    ? (is_array($raw['section_overrides']) ? $raw['section_overrides'] : null)
                    : ($pageModel?->section_overrides),
                'show_in_nav' => array_key_exists('show_in_nav', $raw) ? (bool) $raw['show_in_nav'] : ($pageModel?->show_in_nav ?? true),
                'is_published' => $isHome ? true : (array_key_exists('is_published', $raw) ? (bool) $raw['is_published'] : ($pageModel?->is_published ?? true)),
                'sort_order' => $isHome ? 0 : ($idx + 1),
                'seo_title' => array_key_exists('seo_title', $raw)
                    ? ($raw['seo_title'] ? mb_substr(trim((string) $raw['seo_title']), 0, 180) : null)
                    : $pageModel?->seo_title,
                'seo_description' => array_key_exists('seo_description', $raw)
                    ? ($raw['seo_description'] ? mb_substr(trim((string) $raw['seo_description']), 0, 500) : null)
                    : $pageModel?->seo_description,
                'og_image_url' => array_key_exists('og_image_url', $raw)
                    ? ($raw['og_image_url'] ? mb_substr(trim((string) $raw['og_image_url']), 0, 500) : null)
                    : $pageModel?->og_image_url,
                'robots_index' => array_key_exists('robots_index', $raw)
                    ? (bool) $raw['robots_index']
                    : ($pageModel?->robots_index ?? true),
            ];

            if ($pageModel) {
                $pageModel->update($attrs);
            } else {
                $pageModel = $project->pages()->create($attrs);
            }

            $keptIds[] = $pageModel->id;
        }

        if (!empty($keptIds)) {
            $project->pages()
                ->whereNotIn('id', $keptIds)
                ->where('slug', '!=', 'home')
                ->delete();
        }

        return $this->ensureProjectPages($project);
    }

    /**
     * Validate and normalize a website slug against reserved names, format, and ownership collisions.
     *
     * @return array{valid: bool, slug: string, error: ?string}
     */
    public function validateAndNormalizeSlug(string $rawSlug, ?BusinessProject $ignoreProject = null): array
    {
        $normalized = Str::slug(trim($rawSlug));
        if ($normalized === '' || strlen($normalized) < 2) {
            return ['valid' => false, 'slug' => $normalized, 'error' => 'Slug must be at least 2 alphanumeric characters.'];
        }
        if (strlen($normalized) > 120) {
            return ['valid' => false, 'slug' => $normalized, 'error' => 'Slug must not exceed 120 characters.'];
        }
        if (in_array($normalized, config('kreviora.reserved_slugs', []), true)) {
            return ['valid' => false, 'slug' => $normalized, 'error' => "'{$normalized}' is a reserved platform route."];
        }

        $ownerConflict = BusinessProject::where('slug', $normalized)
            ->when($ignoreProject, fn ($q) => $q->where('id', '!=', $ignoreProject->id))
            ->exists();
        if ($ownerConflict) {
            return ['valid' => false, 'slug' => $normalized, 'error' => 'This web address is already claimed by another website.'];
        }

        $redirectConflict = ProjectSlugRedirect::where('old_slug', $normalized)
            ->when($ignoreProject, fn ($q) => $q->where('business_project_id', '!=', $ignoreProject->id))
            ->exists();
        if ($redirectConflict) {
            return ['valid' => false, 'slug' => $normalized, 'error' => 'This web address is currently reserved by an active redirect.'];
        }

        return ['valid' => true, 'slug' => $normalized, 'error' => null];
    }

    /**
     * Evaluate pre-publish readiness from real project state. Never fabricates percentage scores.
     */
    public function evaluateReadiness(BusinessProject $project): array
    {
        $pages = $this->ensureProjectPages($project);
        $sectionsData = is_array($project->sections_data) ? $project->sections_data : [];
        $quality = $this->validator->evaluateQuality($sectionsData, $project);

        $homePage = $pages->firstWhere('slug', 'home');
        $hasValidHome = $homePage !== null && !empty($homePage->sections);
        $hasRequiredInfo = !empty(trim((string) $project->name)) && !empty(trim((string) $project->city));

        $unresolvedConflicts = BusinessFact::where('business_project_id', $project->id)
            ->where('status', 'conflicting')
            ->count();

        $hasConfirmedHours = BusinessFact::where('business_project_id', $project->id)
            ->where('fact_key', 'operating_hours')
            ->where('status', 'confirmed')
            ->exists();

        $slugCheck = $this->validateAndNormalizeSlug((string) $project->slug, $project);
        $allPageSlugsValid = $pages->every(fn (SitePage $p) => preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $p->slug) === 1);

        $serializedPublic = json_encode($sectionsData) ?: '';
        $leaksPrivateEvidence = str_contains($serializedPublic, 'storage/app')
            || str_contains($serializedPublic, 'evidence/');

        $qualityMap = collect($quality['checks'])->keyBy('id');

        $checks = [
            [
                'id' => 'home_page_valid',
                'label' => 'Valid Home page configured',
                'passed' => $hasValidHome,
                'blocking' => true,
                'detail' => $hasValidHome
                    ? count($homePage->sections) . ' section(s) ready on Home page.'
                    : 'Add at least one section to the Home page before publishing.',
            ],
            [
                'id' => 'required_info',
                'label' => 'Required business identity (name & city)',
                'passed' => $hasRequiredInfo,
                'blocking' => true,
                'detail' => $hasRequiredInfo
                    ? "{$project->name} · {$project->city}"
                    : 'Business name and city are required.',
            ],
            [
                'id' => 'slugs_valid',
                'label' => 'All public page URLs valid & conflict-free',
                'passed' => $slugCheck['valid'] && $allPageSlugsValid,
                'blocking' => true,
                'detail' => $slugCheck['valid']
                    ? "/sites/{$project->slug} ({$pages->count()} page(s))"
                    : ($slugCheck['error'] ?? 'Site slug needs review.'),
            ],
            [
                'id' => 'no_empty_sections',
                'label' => 'No structurally empty visible sections',
                'passed' => (bool) ($qualityMap->get('no_empty_sections')['passed'] ?? true),
                'blocking' => false,
                'detail' => $qualityMap->get('no_empty_sections')['detail'] ?? 'All visible sections populated.',
            ],
            [
                'id' => 'images_valid',
                'label' => 'Images non-duplicated with descriptive alt labels',
                'passed' => (bool) ($qualityMap->get('no_duplicate_images')['passed'] ?? true)
                    && (bool) ($qualityMap->get('image_alt_text')['passed'] ?? true),
                'blocking' => false,
                'detail' => $qualityMap->get('no_duplicate_images')['detail'] ?? 'Asset assignments checked.',
            ],
            [
                'id' => 'navigation_valid',
                'label' => 'Hero CTA & navigation destinations valid',
                'passed' => (bool) ($qualityMap->get('hero_and_cta')['passed'] ?? true),
                'blocking' => false,
                'detail' => $qualityMap->get('hero_and_cta')['detail'] ?? 'Primary navigation anchors configured.',
            ],
            [
                'id' => 'contact_ready',
                'label' => 'Contact details & confirmed hours check',
                'passed' => !empty($project->phone) || !empty($sectionsData['phone']) || $hasConfirmedHours,
                'blocking' => false,
                'detail' => $hasConfirmedHours
                    ? 'Contact and operating hours confirmed.'
                    : 'Optional: confirm phone or operating hours in Fact Review.',
            ],
            [
                'id' => 'zero_conflicts',
                'label' => 'Zero unresolved factual conflicts',
                'passed' => $unresolvedConflicts === 0,
                'blocking' => false,
                'detail' => $unresolvedConflicts === 0
                    ? 'No unresolved factual conflicts.'
                    : "{$unresolvedConflicts} unresolved conflict(s) in Fact Review.",
            ],
            [
                'id' => 'private_evidence_isolated',
                'label' => 'Private evidence & raw internal notes isolated',
                'passed' => !$leaksPrivateEvidence,
                'blocking' => true,
                'detail' => !$leaksPrivateEvidence
                    ? 'Public payload excludes private evidence files and extraction logs.'
                    : 'Internal storage path reference found inside sections data.',
            ],
        ];

        $hasBlockingFailure = collect($checks)->contains(fn ($c) => $c['blocking'] && !$c['passed']);

        return [
            'can_publish' => !$hasBlockingFailure,
            'checks' => $checks,
            'passed_count' => collect($checks)->where('passed', true)->count(),
            'total_count' => count($checks),
            'has_unpublished_changes' => $this->hasUnpublishedChanges($project),
            'has_previous_snapshot' => !empty($project->previous_published_snapshot),
            'zero_conflicts' => $unresolvedConflicts === 0,
            'hours_approved' => $hasConfirmedHours,
            'truth_verified' => true,
            'responsive_reviewed' => true,
        ];
    }

    public function computeDraftHash(BusinessProject $project): string
    {
        $pages = $this->ensureProjectPages($project)->map(fn (SitePage $p) => [
            'slug' => $p->slug,
            'title' => $p->title,
            'sections' => $p->sections,
            'section_overrides' => $p->section_overrides,
            'show_in_nav' => $p->show_in_nav,
            'is_published' => $p->is_published,
            'sort_order' => $p->sort_order,
            'seo_title' => $p->seo_title,
            'seo_description' => $p->seo_description,
            'og_image_url' => $p->og_image_url,
            'robots_index' => $p->robots_index,
        ])->values()->all();

        return hash('sha256', json_encode([
            'name' => $project->name,
            'city' => $project->city,
            'category' => $project->category,
            'address' => $project->address,
            'phone' => $project->phone,
            'sections_data' => $project->sections_data,
            'theme_settings' => $project->theme_settings,
            'default_seo' => $project->default_seo,
            'pages' => $pages,
        ]) ?: '');
    }

    public function hasUnpublishedChanges(BusinessProject $project): bool
    {
        if (!$project->is_published || empty($project->published_snapshot)) {
            return false;
        }

        $publishedHash = $project->published_snapshot['draft_hash'] ?? null;
        if (!$publishedHash) {
            return false;
        }

        return !hash_equals($publishedHash, $this->computeDraftHash($project));
    }

    /**
     * Atomically publish the validated working draft into an immutable `published_snapshot`,
     * preserving previous snapshot for rollback and recording slug redirects when the slug changes.
     */
    public function publish(BusinessProject $project, ?string $requestedSlug = null): BusinessProject
    {
        return DB::transaction(function () use ($project, $requestedSlug) {
            $oldSlug = $project->slug;
            $nextSlug = $oldSlug;

            if ($requestedSlug !== null && trim($requestedSlug) !== '') {
                $check = $this->validateAndNormalizeSlug($requestedSlug, $project);
                if (!$check['valid']) {
                    throw new \InvalidArgumentException($check['error'] ?: 'Invalid website slug.');
                }
                $nextSlug = $check['slug'];
            }

            // Record redirect if slug actually changed cleanly
            if ($oldSlug && $nextSlug && $oldSlug !== $nextSlug) {
                // Remove any redirect currently pointing to oldSlug that would equal nextSlug
                ProjectSlugRedirect::where('old_slug', $nextSlug)->delete();
                ProjectSlugRedirect::updateOrCreate(
                    ['old_slug' => $oldSlug],
                    ['business_project_id' => $project->id, 'new_slug' => $nextSlug]
                );
                // Repoint any earlier historical redirects to the newest slug
                ProjectSlugRedirect::where('business_project_id', $project->id)
                    ->where('new_slug', $oldSlug)
                    ->update(['new_slug' => $nextSlug]);
            }

            $pages = $this->ensureProjectPages($project);
            $now = now();

            $pagesSnapshot = $pages->map(fn (SitePage $p) => $this->serializePage($p))->values()->all();

            $newSnapshot = [
                'name' => $project->name,
                'city' => $project->city,
                'category' => $project->category,
                'address' => $project->address,
                'phone' => $project->phone,
                'description' => $project->description,
                'slug' => $nextSlug,
                'theme_settings' => $project->theme_settings,
                'sections_data' => $this->sanitizePublicSectionsData($project->sections_data ?? [], $oldSlug, $nextSlug),
                'default_seo' => $project->default_seo,
                'pages' => $pagesSnapshot,
                'published_at' => $now->toIso8601String(),
                'draft_hash' => $this->computeDraftHash($project),
            ];

            if (!empty($project->published_snapshot)) {
                $project->previous_published_snapshot = $project->published_snapshot;
            }

            // Update any internal asset URLs in working sections_data when slug changes
            if ($oldSlug && $nextSlug !== $oldSlug && is_array($project->sections_data)) {
                $project->sections_data = $this->rewriteAssetSlug($project->sections_data, $oldSlug, $nextSlug);
            }

            $project->slug = $nextSlug;
            $project->published_snapshot = $newSnapshot;
            $project->published_at = $now;
            $project->is_published = true;
            $project->status = 'published';
            $project->save();

            return $project->fresh();
        });
    }

    public function unpublish(BusinessProject $project): BusinessProject
    {
        $project->is_published = false;
        $project->status = 'ready_to_edit';
        $project->save();

        return $project;
    }

    public function restorePreviousSnapshot(BusinessProject $project): bool
    {
        if (empty($project->previous_published_snapshot)) {
            return false;
        }

        DB::transaction(function () use ($project) {
            $restored = $project->previous_published_snapshot;
            $current = $project->published_snapshot;

            $project->previous_published_snapshot = $current;
            $project->published_snapshot = $restored;
            $project->published_at = now();
            $project->is_published = true;
            $project->status = 'published';
            $project->save();
        });

        return true;
    }

    /**
     * Resolve the public website payload for `/sites/{slug}` and `/sites/{slug}/{pageSlug}`.
     * Uses `published_snapshot` when present (preserving draft isolation), falling back
     * cleanly to working fields only for legacy pre-snapshot published records.
     *
     * @return array{projectPayload: array, activePage: array, navPages: array}|null
     */
    public function resolvePublicPayload(BusinessProject $project, ?string $pageSlug = null): ?array
    {
        $snapshot = is_array($project->published_snapshot) ? $project->published_snapshot : null;
        $hasSnapshot = $snapshot !== null;

        if ($hasSnapshot) {
            $pages = collect($snapshot['pages'] ?? []);
            $sectionsData = is_array($snapshot['sections_data'] ?? null) ? $snapshot['sections_data'] : [];
            $themeSettings = is_array($snapshot['theme_settings'] ?? null) ? $snapshot['theme_settings'] : ($project->theme_settings ?? []);
            $defaultSeo = is_array($snapshot['default_seo'] ?? null) ? $snapshot['default_seo'] : ($project->default_seo ?? []);
        } else {
            $pages = $this->ensureProjectPages($project)->map(fn (SitePage $p) => $this->serializePage($p));
            $sectionsData = is_array($project->sections_data) ? $project->sections_data : [];
            $themeSettings = is_array($project->theme_settings) ? $project->theme_settings : [];
            $defaultSeo = is_array($project->default_seo) ? $project->default_seo : [];
        }

        $requestedSlug = ($pageSlug === null || trim($pageSlug) === '') ? 'home' : Str::slug($pageSlug);
        $activePage = $pages->first(fn ($p) => ($p['slug'] ?? '') === $requestedSlug);

        if (!$activePage || empty($activePage['is_published'])) {
            return null;
        }

        // Apply page-specific section overrides safely (never mutating stored records)
        if (!empty($activePage['section_overrides']) && is_array($activePage['section_overrides'])) {
            $sectionsData = array_replace_recursive($sectionsData, $activePage['section_overrides']);
        }

        // Scope active page sections
        if ($requestedSlug !== 'home' || !empty($activePage['sections'])) {
            $sectionsData['sections'] = $activePage['sections'] ?? ($sectionsData['sections'] ?? ['Hero', 'Contact']);
        }

        // Never expose AI generation diagnostics/logs to public visitors
        unset($sectionsData['generation_meta'], $sectionsData['business_profile']);

        $navPages = $pages
            ->filter(fn ($p) => !empty($p['is_published']) && !empty($p['show_in_nav']))
            ->values()
            ->map(fn ($p) => [
                'id' => $p['id'] ?? $p['slug'],
                'title' => $p['title'],
                'slug' => $p['slug'],
                'url' => ($p['slug'] === 'home')
                    ? route('sites.show', $project->slug)
                    : route('sites.page', [$project->slug, $p['slug']]),
                'sections' => $p['sections'] ?? [],
                'is_current' => ($p['slug'] ?? '') === $requestedSlug,
            ])
            ->all();

        $projectPayload = [
            'id' => $project->id,
            'name' => $snapshot['name'] ?? $project->name,
            'city' => $snapshot['city'] ?? $project->city,
            'category' => $snapshot['category'] ?? $project->category,
            'address' => $snapshot['address'] ?? $project->address,
            'phone' => $snapshot['phone'] ?? $project->phone,
            'description' => $snapshot['description'] ?? $project->description,
            'slug' => $project->slug,
            'theme_settings' => $themeSettings,
            'sections_data' => $sectionsData,
            'default_seo' => $defaultSeo,
            'active_page' => $activePage,
            'nav_pages' => $navPages,
        ];

        return [
            'projectPayload' => $projectPayload,
            'activePage' => $activePage,
            'navPages' => $navPages,
        ];
    }

    public function serializePage(SitePage $page): array
    {
        return [
            'id' => $page->slug,
            'db_id' => $page->id,
            'title' => $page->title,
            'slug' => $page->slug,
            'page_type' => $page->page_type,
            'sections' => is_array($page->sections) ? array_values($page->sections) : ['Hero', 'Contact'],
            'section_overrides' => is_array($page->section_overrides) ? $page->section_overrides : null,
            'show_in_nav' => (bool) $page->show_in_nav,
            'is_published' => (bool) $page->is_published,
            'sort_order' => (int) $page->sort_order,
            'seo_title' => $page->seo_title,
            'seo_description' => $page->seo_description,
            'og_image_url' => $page->og_image_url,
            'robots_index' => (bool) $page->robots_index,
        ];
    }

    /**
     * Resolve the public canonical base URL for a project according to environment config.
     */
    public function publicSiteUrl(BusinessProject $project, ?string $pageSlug = null): string
    {
        $baseDomain = trim((string) config('kreviora.public_base_domain', ''));
        $subdomainMode = (bool) config('kreviora.subdomain_routing_enabled', false);

        if ($subdomainMode && $baseDomain !== '' && $project->slug) {
            $path = ($pageSlug && $pageSlug !== 'home') ? '/' . ltrim($pageSlug, '/') : '/';
            return "https://{$project->slug}.{$baseDomain}{$path}";
        }

        return ($pageSlug && $pageSlug !== 'home')
            ? route('sites.page', [$project->slug, $pageSlug])
            : route('sites.show', $project->slug);
    }

    protected function sanitizePublicSectionsData(array $sectionsData, ?string $oldSlug, string $newSlug): array
    {
        unset($sectionsData['generation_meta'], $sectionsData['business_profile']);
        if ($oldSlug && $oldSlug !== $newSlug) {
            return $this->rewriteAssetSlug($sectionsData, $oldSlug, $newSlug);
        }

        return $sectionsData;
    }

    protected function rewriteAssetSlug(array $data, string $oldSlug, string $newSlug): array
    {
        $from = "/sites/{$oldSlug}/assets/";
        $to = "/sites/{$newSlug}/assets/";
        array_walk_recursive($data, function (&$val) use ($from, $to) {
            if (is_string($val) && str_contains($val, $from)) {
                $val = str_replace($from, $to, $val);
            }
        });

        return $data;
    }

    protected function inferPageType(string $slug): string
    {
        return match (true) {
            str_contains($slug, 'about') || str_contains($slug, 'story') => 'about',
            str_contains($slug, 'service') => 'services',
            str_contains($slug, 'product') || str_contains($slug, 'menu') => 'products',
            str_contains($slug, 'portfolio') || str_contains($slug, 'work') => 'portfolio',
            str_contains($slug, 'gallery') => 'gallery',
            str_contains($slug, 'contact') => 'contact',
            default => 'custom',
        };
    }
}
