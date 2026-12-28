<?php

namespace App\Services;

use App\Models\BusinessProject;
use App\Models\SitePage;
use Illuminate\Support\Str;

class SeoService
{
    protected PublishingService $publishingService;

    public function __construct(?PublishingService $publishingService = null)
    {
        $this->publishingService = $publishingService ?? app(PublishingService::class);
    }

    /**
     * Build complete grounded SEO metadata & Schema.org JSON-LD for a public page.
     * Never fabricates reviews, ratings, prices, or unverified opening hours.
     */
    public function buildPageMeta(array $projectPayload, array $activePage, string $originUrl): array
    {
        $name = trim((string) ($projectPayload['name'] ?? 'Business Website'));
        $city = trim((string) ($projectPayload['city'] ?? ''));
        $category = trim((string) ($projectPayload['category'] ?? ''));
        $slug = (string) ($projectPayload['slug'] ?? '');
        $pageSlug = (string) ($activePage['slug'] ?? 'home');
        $pageTitle = trim((string) ($activePage['title'] ?? 'Home'));
        $sectionsData = is_array($projectPayload['sections_data'] ?? null) ? $projectPayload['sections_data'] : [];
        $defaultSeo = is_array($projectPayload['default_seo'] ?? null) ? $projectPayload['default_seo'] : [];

        $defaultTitle = ($pageSlug === 'home')
            ? trim(implode(' — ', array_filter([$name, $category ?: null, $city ?: null])))
            : "{$pageTitle} — {$name}" . ($city ? " ({$city})" : '');

        $seoTitle = trim((string) ($activePage['seo_title'] ?? '')) ?: $defaultTitle;

        $fallbackDesc = trim((string) ($projectPayload['description']
            ?? ($sectionsData['hero']['subheading'] ?? '')
            ?? ($sectionsData['subheadline'] ?? '')));
        if ($fallbackDesc === '') {
            $fallbackDesc = trim(implode(' in ', array_filter([$category ?: $name, $city ?: null])));
        }
        $seoDescription = Str::limit(
            trim((string) ($activePage['seo_description'] ?? '')) ?: $fallbackDesc,
            160,
            '...'
        );

        $canonicalPath = ($pageSlug === 'home')
            ? "/sites/{$slug}"
            : "/sites/{$slug}/{$pageSlug}";
        $canonicalUrl = rtrim($originUrl, '/') . $canonicalPath;

        $heroImage = $sectionsData['hero']['image'] ?? $sectionsData['hero_image'] ?? null;
        $firstGallery = $sectionsData['gallery'][0]['url'] ?? null;
        $ogImage = trim((string) ($activePage['og_image_url'] ?? ''))
            ?: ($defaultSeo['og_image_url'] ?? null)
            ?: $heroImage
            ?: $firstGallery;
        if ($ogImage && str_starts_with($ogImage, '/')) {
            $ogImage = rtrim($originUrl, '/') . $ogImage;
        }

        $favicon = $defaultSeo['favicon_url']
            ?? ($sectionsData['brand_identity']['logo_url'] ?? null);

        $robots = (!empty($activePage['robots_index'])) ? 'index, follow' : 'noindex, nofollow';

        $jsonLd = null;
        if ($pageSlug === 'home' && !empty($activePage['robots_index'])) {
            $schemaType = $this->resolveSchemaType($category);
            $ld = [
                '@context' => 'https://schema.org',
                '@type' => $schemaType,
                'name' => $name,
                'url' => $canonicalUrl,
            ];
            if ($seoDescription !== '') {
                $ld['description'] = $seoDescription;
            }
            if ($ogImage) {
                $ld['image'] = $ogImage;
            }
            $phone = $sectionsData['phone'] ?? $sectionsData['contact']['phone'] ?? $projectPayload['phone'] ?? null;
            if (!empty($phone)) {
                $ld['telephone'] = $phone;
            }
            $address = $sectionsData['address'] ?? $sectionsData['contact']['address'] ?? $projectPayload['address'] ?? null;
            if (!empty($address) || !empty($city)) {
                $ld['address'] = array_filter([
                    '@type' => 'PostalAddress',
                    'streetAddress' => $address ?: null,
                    'addressLocality' => $city ?: null,
                ]);
            }
            $hours = $sectionsData['operating_hours'] ?? $sectionsData['contact']['hours'] ?? null;
            if (!empty($hours)) {
                $ld['openingHours'] = $hours;
            }

            $jsonLd = $ld;
        }

        return [
            'title' => $seoTitle,
            'description' => $seoDescription,
            'canonical' => $canonicalUrl,
            'robots' => $robots,
            'og_title' => $seoTitle,
            'og_description' => $seoDescription,
            'og_image' => $ogImage,
            'og_type' => 'website',
            'favicon' => $favicon,
            'json_ld' => $jsonLd,
        ];
    }

    /**
     * Generate sitemap.xml containing strictly published websites and their indexable published pages.
     */
    public function generateSitemapXml(string $originUrl, ?BusinessProject $onlyProject = null): string
    {
        $base = rtrim($originUrl, '/');

        $projects = BusinessProject::where('is_published', true)
            ->when($onlyProject, fn ($q) => $q->where('id', $onlyProject->id))
            ->whereNotNull('slug')
            ->get();

        $urls = [];

        foreach ($projects as $project) {
            $snapshot = is_array($project->published_snapshot) ? $project->published_snapshot : null;
            $pages = $snapshot && is_array($snapshot['pages'] ?? null)
                ? collect($snapshot['pages'])
                : $this->publishingService->ensureProjectPages($project)->map(fn (SitePage $p) => $this->publishingService->serializePage($p));

            foreach ($pages as $page) {
                if (empty($page['is_published']) || empty($page['robots_index'])) {
                    continue;
                }
                $pageSlug = (string) ($page['slug'] ?? 'home');
                $loc = ($pageSlug === 'home')
                    ? "{$base}/sites/{$project->slug}"
                    : "{$base}/sites/{$project->slug}/{$pageSlug}";

                $lastmod = $project->published_at?->toAtomString()
                    ?? $project->updated_at?->toAtomString()
                    ?? now()->toAtomString();

                $urls[] = [
                    'loc' => $loc,
                    'lastmod' => $lastmod,
                    'priority' => $pageSlug === 'home' ? '1.0' : '0.8',
                ];
            }
        }

        $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
        $xml .= "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
        foreach ($urls as $u) {
            $locEsc = htmlspecialchars($u['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $modEsc = htmlspecialchars($u['lastmod'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $xml .= "  <url>\n";
            $xml .= "    <loc>{$locEsc}</loc>\n";
            $xml .= "    <lastmod>{$modEsc}</lastmod>\n";
            $xml .= "    <priority>{$u['priority']}</priority>\n";
            $xml .= "  </url>\n";
        }
        $xml .= "</urlset>\n";

        return $xml;
    }

    public function generateRobotsTxt(string $originUrl): string
    {
        $base = rtrim($originUrl, '/');
        return implode("\n", [
            'User-agent: *',
            'Allow: /sites/',
            'Disallow: /dashboard',
            'Disallow: /projects/',
            'Disallow: /login',
            'Disallow: /register',
            'Disallow: /profile',
            "Sitemap: {$base}/sitemap.xml",
            '',
        ]);
    }

    protected function resolveSchemaType(string $category): string
    {
        $lower = strtolower($category);
        if (str_contains($lower, 'bakery') || str_contains($lower, 'patisserie')) {
            return 'Bakery';
        }
        if (str_contains($lower, 'restaurant') || str_contains($lower, 'cafe') || str_contains($lower, 'bistro') || str_contains($lower, 'dining')) {
            return 'Restaurant';
        }
        if (str_contains($lower, 'hotel') || str_contains($lower, 'lodg') || str_contains($lower, 'resort')) {
            return 'LodgingBusiness';
        }
        if (str_contains($lower, 'architect') || str_contains($lower, 'design') || str_contains($lower, 'legal') || str_contains($lower, 'consult')) {
            return 'ProfessionalService';
        }
        if ($lower !== '') {
            return 'LocalBusiness';
        }

        return 'Organization';
    }
}
