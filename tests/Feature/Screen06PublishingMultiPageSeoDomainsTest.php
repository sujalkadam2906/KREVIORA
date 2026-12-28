<?php

namespace Tests\Feature;

use App\Models\BusinessProject;
use App\Models\CustomDomain;
use App\Models\SitePage;
use App\Models\User;
use App\Services\DomainManagementService;
use App\Services\PublishingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Screen06PublishingMultiPageSeoDomainsTest extends TestCase
{
    use RefreshDatabase;

    protected function makeProject(User $user, array $overrides = []): BusinessProject
    {
        return BusinessProject::create(array_merge([
            'user_id' => $user->id,
            'name' => 'Atelier Mercer Studio',
            'city' => 'Pune',
            'category' => 'Architecture & Design Studio',
            'description' => 'Spatial residential and civic architecture studio focused on natural stone and timber.',
            'phone' => '+91 20 5550 8821',
            'address' => '24 Lane Cove Way',
            'slug' => 'atelier-mercer-pub-' . uniqid(),
            'status' => 'ready_to_edit',
            'theme_settings' => ['theme' => 'elegant-premium', 'user_customized' => true],
            'sections_data' => [
                'sections' => ['Hero', 'Story', 'Services', 'Contact'],
                'hidden' => [],
                'headline' => 'Atelier Mercer Studio',
                'subheadline' => 'Spatial residential and civic architecture.',
                'story_body' => 'Architectural studio crafting tactile spaces.',
                'offerings' => [
                    ['title' => 'Residential Architecture', 'desc' => 'Bespoke homes.', 'badge' => 'Studio'],
                ],
                'contact' => ['name' => 'Atelier Mercer Studio', 'city' => 'Pune', 'phone' => '+91 20 5550 8821'],
            ],
        ], $overrides));
    }

    public function test_publishing_lifecycle_snapshot_separation_and_rollback(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $project = $this->makeProject($owner, ['slug' => 'mercer-snapshot']);

        // Intruder cannot view publish page or trigger mutations
        $this->actingAs($intruder)->get(route('projects.publish', $project))->assertStatus(403);
        $this->actingAs($intruder)->post(route('projects.publish-site', $project), ['slug' => 'hacked'])->assertStatus(403);

        // Publish v1
        $this->actingAs($owner)
            ->post(route('projects.publish-site', $project), ['slug' => 'mercer-snapshot'])
            ->assertRedirect(route('projects.publish', $project));

        $project->refresh();
        $this->assertTrue((bool) $project->is_published);
        $this->assertNotNull($project->published_snapshot);
        $this->assertNotNull($project->published_at);

        // Public sees v1 headline
        $this->get(route('sites.show', 'mercer-snapshot'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Sites/Public')
                ->where('project.sections_data.headline', 'Atelier Mercer Studio')
            );

        // Owner edits working draft in Editor WITHOUT republishing
        $draftSections = $project->sections_data;
        $draftSections['headline'] = 'Unpublished Work In Progress';
        $draftSections['hero']['heading'] = 'Unpublished Work In Progress';
        $this->actingAs($owner)
            ->patchJson(route('projects.update-sections', $project), ['sections_data' => $draftSections])
            ->assertOk();

        // Public visitors STILL see approved v1 snapshot, NOT draft edit
        $this->get(route('sites.show', 'mercer-snapshot'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('project.sections_data.headline', 'Atelier Mercer Studio')
            );

        // Readiness detects unpublished working draft delta cleanly
        $readiness = app(PublishingService::class)->evaluateReadiness($project->fresh());
        $this->assertTrue($readiness['has_unpublished_changes']);

        // Republish v2 -> public now sees v2 and v1 moves to previous_published_snapshot
        $this->actingAs($owner)
            ->post(route('projects.publish-site', $project), ['slug' => 'mercer-snapshot'])
            ->assertRedirect(route('projects.publish', $project));

        $this->get(route('sites.show', 'mercer-snapshot'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('project.sections_data.headline', 'Unpublished Work In Progress')
            );

        // Restore previous published snapshot (rolls back cleanly to v1)
        $this->actingAs($owner)
            ->post(route('projects.restore-snapshot', $project))
            ->assertRedirect();

        $this->get(route('sites.show', 'mercer-snapshot'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('project.sections_data.headline', 'Atelier Mercer Studio')
            );

        // Unpublish removes public access immediately
        $this->actingAs($owner)->post(route('projects.unpublish-site', $project))->assertRedirect();
        $this->get(route('sites.show', 'mercer-snapshot'))->assertStatus(404);
    }

    public function test_multipage_persistence_public_routing_unpublished_page_denial_and_404(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $project = $this->makeProject($owner, ['slug' => 'multipage-studio']);

        // Create two additional pages: About (published) and Internal Draft (unpublished)
        $this->actingAs($owner)
            ->post(route('projects.pages.store', $project), [
                'title' => 'About Us',
                'slug' => 'about-us',
                'sections' => ['Story', 'Contact'],
                'show_in_nav' => true,
                'is_published' => true,
            ])
            ->assertRedirect();

        $this->actingAs($owner)
            ->post(route('projects.pages.store', $project), [
                'title' => 'Secret Draft',
                'slug' => 'secret-draft',
                'sections' => ['Services', 'Contact'],
                'show_in_nav' => false,
                'is_published' => false,
            ])
            ->assertRedirect();

        $aboutPage = $project->pages()->where('slug', 'about-us')->firstOrFail();

        // Cross-user page mutation denied cleanly
        $this->actingAs($other)
            ->patch(route('projects.pages.update', [$project, $aboutPage]), ['title' => 'Hijacked'])
            ->assertStatus(403);

        // Owner sets custom SEO on About page
        $this->actingAs($owner)
            ->patch(route('projects.pages.update', [$project, $aboutPage]), [
                'seo_title' => 'About Mercer Studio Architecture in Pune',
                'seo_description' => 'Discover our tactile design approach in Pune.',
                'robots_index' => true,
            ])
            ->assertRedirect();

        // Publish website
        $this->actingAs($owner)
            ->post(route('projects.publish-site', $project), ['slug' => 'multipage-studio'])
            ->assertRedirect();

        // Public Home & nested /about-us resolve cleanly with per-page SEO meta
        $this->get('/sites/multipage-studio')
            ->assertOk()
            ->assertSee('Atelier Mercer Studio');

        $aboutRes = $this->get('/sites/multipage-studio/about-us');
        $aboutRes->assertOk()
            ->assertSee('About Mercer Studio Architecture in Pune')
            ->assertSee('Discover our tactile design approach in Pune.')
            ->assertInertia(fn (Assert $page) => $page
                ->component('Sites/Public')
                ->where('activePage.slug', 'about-us')
                ->where('seoMeta.title', 'About Mercer Studio Architecture in Pune')
            );

        // Unpublished page cannot be accessed by guessing URL, unknown slug returns 404
        $this->get('/sites/multipage-studio/secret-draft')->assertStatus(404);
        $this->get('/sites/multipage-studio/non-existent-page')->assertStatus(404);

        // Home page cannot be deleted
        $homePage = $project->pages()->where('slug', 'home')->firstOrFail();
        $this->actingAs($owner)
            ->delete(route('projects.pages.destroy', [$project, $homePage]))
            ->assertSessionHasErrors('page');
    }

    public function test_slug_reserved_words_uniqueness_and_301_redirects(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $projectA = $this->makeProject($owner, ['slug' => 'alpha-studio']);
        $projectB = $this->makeProject($other, ['slug' => 'beta-studio']);

        // Reserved slugs rejected
        $this->actingAs($owner)
            ->post(route('projects.publish-site', $projectA), ['slug' => 'dashboard'])
            ->assertSessionHasErrors('slug');

        // Cannot claim another owner's slug
        $this->actingAs($owner)
            ->post(route('projects.publish-site', $projectA), ['slug' => 'beta-studio'])
            ->assertSessionHasErrors('slug');

        // Publish under alpha-studio, then rename to alpha-studio-pune -> old slug 301 redirects
        $this->actingAs($owner)
            ->post(route('projects.publish-site', $projectA), ['slug' => 'alpha-studio'])
            ->assertRedirect();
        $this->actingAs($owner)
            ->post(route('projects.publish-site', $projectA), ['slug' => 'alpha-studio-pune'])
            ->assertRedirect();

        $redirectRes = $this->get('/sites/alpha-studio');
        $redirectRes->assertStatus(301);
        $this->assertStringContainsString('/sites/alpha-studio-pune', (string) $redirectRes->headers->get('Location'));

        // Other user cannot claim active redirect old_slug
        $this->actingAs($other)
            ->post(route('projects.publish-site', $projectB), ['slug' => 'alpha-studio'])
            ->assertSessionHasErrors('slug');
    }

    public function test_seo_sitemap_and_robots_exclude_unpublished_and_noindex_pages(): void
    {
        $owner = User::factory()->create();

        $publishedProj = $this->makeProject($owner, ['slug' => 'published-bakery', 'category' => 'Artisan Bakery']);
        $publishedProj->pages()->create([
            'title' => 'Menu',
            'slug' => 'menu',
            'sections' => ['Services', 'Contact'],
            'is_published' => true,
            'robots_index' => true,
        ]);
        $publishedProj->pages()->create([
            'title' => 'Hidden SEO',
            'slug' => 'hidden-seo',
            'sections' => ['Story'],
            'is_published' => true,
            'robots_index' => false,
        ]);
        $this->actingAs($owner)->post(route('projects.publish-site', $publishedProj), ['slug' => 'published-bakery']);

        $unpublishedProj = $this->makeProject($owner, ['slug' => 'private-unpublished']);
        $this->actingAs($owner)->get(route('projects.publish', $unpublishedProj)); // ensure home page exists, still unpublished

        $sitemap = $this->get('/sitemap.xml');
        $sitemap->assertOk()
            ->assertHeader('Content-Type', 'application/xml; charset=UTF-8')
            ->assertSee('/sites/published-bakery')
            ->assertSee('/sites/published-bakery/menu')
            ->assertDontSee('/sites/published-bakery/hidden-seo')
            ->assertDontSee('/sites/private-unpublished');

        // Site-specific sitemap for unpublished project returns 404
        $this->get('/sites/private-unpublished/sitemap.xml')->assertStatus(404);

        // Robots.txt blocks admin/dashboard routes and exposes sitemap
        $this->get('/robots.txt')
            ->assertOk()
            ->assertSee('Disallow: /dashboard')
            ->assertSee('Disallow: /projects/')
            ->assertSee('Sitemap:');

        // JSON-LD LocalBusiness/Bakery present in public home HTML without fabricated rating/review claims
        $homeRes = $this->get('/sites/published-bakery');
        $homeRes->assertOk();
        $homeHtml = $homeRes->getContent();
        $this->assertStringContainsString('application/ld+json', $homeHtml);
        $this->assertStringNotContainsString('aggregateRating', $homeHtml);
    }

    public function test_custom_domain_validation_ownership_and_txt_verification_security(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $project = $this->makeProject($owner, ['slug' => 'domain-proj']);
        $otherProject = $this->makeProject($intruder, ['slug' => 'other-dom-proj']);

        // Reject localhost / IP / malformed domains
        $domainService = app(DomainManagementService::class);
        $this->assertFalse($domainService->validateHostname('192.168.1.10')['valid']);
        $this->assertFalse($domainService->validateHostname('localhost')['valid']);
        $this->assertFalse($domainService->validateHostname('internal.local')['valid']);

        // Owner adds valid custom domain
        $this->actingAs($owner)
            ->post(route('projects.domains.store', $project), ['domain' => 'https://www.studio-mercer.example/path'])
            ->assertRedirect();

        $domain = CustomDomain::where('domain', 'www.studio-mercer.example')->firstOrFail();
        $this->assertSame('pending_verification', $domain->status);
        $this->assertSame('not_configured', $domain->ssl_status);

        // Intruder cannot claim duplicate domain or verify/remove owner's domain
        $this->actingAs($intruder)
            ->post(route('projects.domains.store', $otherProject), ['domain' => 'www.studio-mercer.example'])
            ->assertSessionHasErrors('domain');

        $this->actingAs($intruder)
            ->post(route('projects.domains.verify', [$project, $domain]))
            ->assertStatus(403);

        // Failed TXT verification must keep domain unverified
        $failed = $domainService->verifyDomain($domain, fn () => ['wrong-token']);
        $this->assertSame('failed', $failed->status);
        $this->assertNull($domainService->resolveVerifiedProjectByHost('www.studio-mercer.example'));

        // Cannot set unverified domain as primary
        $this->actingAs($owner)
            ->post(route('projects.domains.primary', [$project, $domain]))
            ->assertSessionHasErrors('domain');

        // Matching TXT token marks verified (honest ssl_status) and resolves only when project is published
        $verified = $domainService->verifyDomain($failed, fn () => [$domain->verification_token]);
        $this->assertSame('verified', $verified->status);
        $this->assertSame('requires_proxy_tls', $verified->ssl_status);
        $this->assertNull($domainService->resolveVerifiedProjectByHost('www.studio-mercer.example'));

        $this->actingAs($owner)->post(route('projects.publish-site', $project), ['slug' => 'domain-proj']);
        $resolved = $domainService->resolveVerifiedProjectByHost('www.studio-mercer.example');
        $this->assertSame($project->id, $resolved?->id);
    }
}
