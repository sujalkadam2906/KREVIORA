<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\PublicSiteController;
use App\Services\DomainManagementService;
use App\Services\PublishingService;
use App\Services\SeoService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function (Request $request, DomainManagementService $domains, PublishingService $publishing, SeoService $seo) {
    $verifiedProject = $domains->resolveVerifiedProjectByHost($request->getHost());
    if ($verifiedProject) {
        return app(PublicSiteController::class)->renderPublishedProject($request, $verifiedProject, $publishing, $seo, null);
    }

    if (auth()->check()) {
        return redirect()->route('dashboard');
    }

    return Inertia::render('Welcome');
});

// Technical SEO Routes
Route::get('/sitemap.xml', [PublicSiteController::class, 'sitemap'])->name('sitemap.xml');
Route::get('/robots.txt', [PublicSiteController::class, 'robots'])->name('robots.txt');

// Public Website Routes (No Auth Required)
Route::get('/sites/{slug}', [PublicSiteController::class, 'show'])->name('sites.show');
Route::get('/sites/{slug}/sitemap.xml', [PublicSiteController::class, 'siteSitemap'])->name('sites.sitemap');
Route::get('/sites/{slug}/assets/{evidence}', [PublicSiteController::class, 'asset'])->name('sites.asset');
Route::get('/sites/{slug}/{pageSlug}', [PublicSiteController::class, 'show'])
    ->where('pageSlug', '[a-z0-9-]+')
    ->name('sites.page');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // Project Creation & Intake
    Route::get('/projects/create', [ProjectController::class, 'create'])->name('projects.create');
    Route::post('/projects', [ProjectController::class, 'store'])->name('projects.store');
    Route::post('/projects/save-draft', [ProjectController::class, 'saveDraft'])->name('projects.save-draft');
    Route::get('/projects/{project}/edit', [ProjectController::class, 'editIntake'])->name('projects.edit');
    Route::put('/projects/{project}', [ProjectController::class, 'updateIntake'])->name('projects.update');

    // Review & Verification
    Route::get('/projects/{project}/review', [ProjectController::class, 'review'])->name('projects.review');
    Route::post('/projects/{project}/facts', [ProjectController::class, 'storeFact'])->name('projects.facts.store');
    Route::patch('/projects/{project}/facts/{fact}', [ProjectController::class, 'updateFact'])->name('projects.facts.update');
    Route::post('/projects/{project}/confirm-facts', [ProjectController::class, 'confirmFacts'])->name('projects.confirm-facts');
    Route::post('/projects/{project}/facts/{fact}/resolve', [ProjectController::class, 'resolveFact'])->name('projects.facts.resolve');
    Route::delete('/projects/{project}/evidences/{evidence}', [ProjectController::class, 'destroyEvidence'])->name('projects.evidences.destroy');

    // Generation
    Route::get('/projects/{project}/generation', [ProjectController::class, 'generation'])->name('projects.generation');
    Route::post('/projects/{project}/generate-site', [ProjectController::class, 'generateSite'])->name('projects.generate-site');

    // Website Editor
    Route::get('/projects/{project}/editor', [ProjectController::class, 'editor'])->name('projects.editor');
    Route::patch('/projects/{project}/sections', [ProjectController::class, 'updateSections'])->name('projects.update-sections');
    Route::post('/projects/{project}/regenerate-section', [ProjectController::class, 'regenerateSection'])->name('projects.regenerate-section');
    Route::post('/projects/{project}/images', [ProjectController::class, 'uploadImage'])->name('projects.images.store');
    Route::delete('/projects/{project}/images/{evidence}', [ProjectController::class, 'destroyImage'])->name('projects.images.destroy');

    // Publishing, Multi-Page, SEO & Domains
    Route::get('/projects/{project}/publish', [ProjectController::class, 'publish'])->name('projects.publish');
    Route::post('/projects/{project}/publish', [ProjectController::class, 'publishSite'])->name('projects.publish-site');
    Route::post('/projects/{project}/unpublish', [ProjectController::class, 'unpublishSite'])->name('projects.unpublish-site');
    Route::post('/projects/{project}/restore-snapshot', [ProjectController::class, 'restoreSnapshot'])->name('projects.restore-snapshot');
    Route::get('/projects/{project}/check-slug', [ProjectController::class, 'checkSlug'])->name('projects.check-slug');

    Route::post('/projects/{project}/pages', [ProjectController::class, 'storePage'])->name('projects.pages.store');
    Route::patch('/projects/{project}/pages/{page}', [ProjectController::class, 'updatePage'])->name('projects.pages.update');
    Route::delete('/projects/{project}/pages/{page}', [ProjectController::class, 'destroyPage'])->name('projects.pages.destroy');

    Route::post('/projects/{project}/domains', [ProjectController::class, 'storeDomain'])->name('projects.domains.store');
    Route::post('/projects/{project}/domains/{domain}/verify', [ProjectController::class, 'verifyDomain'])->name('projects.domains.verify');
    Route::post('/projects/{project}/domains/{domain}/primary', [ProjectController::class, 'setPrimaryDomain'])->name('projects.domains.primary');
    Route::delete('/projects/{project}/domains/{domain}', [ProjectController::class, 'destroyDomain'])->name('projects.domains.destroy');

    // Actions
    Route::post('/projects/{project}/duplicate', [ProjectController::class, 'duplicate'])->name('projects.duplicate');
    Route::delete('/projects/{project}', [ProjectController::class, 'destroy'])->name('projects.destroy');

    // Profile
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
