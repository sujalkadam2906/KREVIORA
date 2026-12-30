<?php

namespace App\Http\Controllers;

use App\Models\BusinessProject;
use App\Models\ProjectSlugRedirect;
use App\Services\PublishingService;
use App\Services\SeoService;
use App\Services\WorkspaceService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\View;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PublicSiteController extends Controller
{
    public function show(
        Request $request,
        PublishingService $publishing,
        SeoService $seo,
        string $slug,
        ?string $pageSlug = null
    ): Response|RedirectResponse {
        $project = BusinessProject::where('slug', $slug)->first();

        if (!$project) {
            $redirect = ProjectSlugRedirect::where('old_slug', $slug)->first();
            if ($redirect) {
                $target = BusinessProject::find($redirect->business_project_id);
                if ($target && $target->is_published && $target->slug) {
                    $dest = $pageSlug
                        ? route('sites.page', [$target->slug, $pageSlug])
                        : route('sites.show', $target->slug);
                    return redirect()->to($dest, 301);
                }
            }
            abort(404);
        }

        return $this->renderPublishedProject($request, $project, $publishing, $seo, $pageSlug);
    }

    public function renderPublishedProject(
        Request $request,
        BusinessProject $project,
        PublishingService $publishing,
        SeoService $seo,
        ?string $pageSlug = null
    ): Response {
        if (!$project->is_published) {
            abort(404);
        }

        $resolved = $publishing->resolvePublicPayload($project, $pageSlug);
        if (!$resolved) {
            abort(404);
        }

        // Only expose approved public image metadata (never private documents or extracted_text)
        $imageAssets = $project->evidences()
            ->where('file_type', 'image')
            ->get()
            ->filter(fn ($ev) => ($ev->metadata['is_usable'] ?? true) !== false)
            ->map(fn ($ev) => [
                'id' => $ev->id,
                'file_name' => $ev->file_name,
                'title' => $ev->metadata['label'] ?? null,
                'url' => route('sites.asset', [$project->slug, $ev->id]),
                'category' => $ev->metadata['category'] ?? 'gallery',
                'page' => $ev->metadata['page'] ?? null,
                'width' => $ev->metadata['width'] ?? null,
                'height' => $ev->metadata['height'] ?? null,
            ])
            ->values()
            ->toArray();

        $projectPayload = array_merge($resolved['projectPayload'], [
            'image_assets' => $imageAssets,
        ]);

        $seoMeta = $seo->buildPageMeta($projectPayload, $resolved['activePage'], $request->getSchemeAndHttpHost());
        View::share('seoMeta', $seoMeta);

        return Inertia::render('Sites/Public', [
            'project' => $projectPayload,
            'activePage' => $resolved['activePage'],
            'navPages' => $resolved['navPages'],
            'seoMeta' => $seoMeta,
        ]);
    }

    public function asset(string $slug, int $evidenceId): BinaryFileResponse
    {
        $project = BusinessProject::where('slug', $slug)->firstOrFail();

        // Allow access if published, or if the authenticated user belongs to the owning workspace
        if (!$project->is_published) {
            $user = auth()->user();
            if (!$user || !app(WorkspaceService::class)->canAccessProject($user, $project, 'view')) {
                abort(404, 'Project is not published.');
            }
        }

        $evidence = $project->evidences()
            ->where('id', $evidenceId)
            ->where('file_type', 'image')
            ->firstOrFail();

        $fullPath = Storage::disk('local')->path($evidence->file_path);
        if (!file_exists($fullPath)) {
            $metadata = $evidence->metadata ?? [];
            if (!empty($metadata['base64_data'])) {
                $dir = dirname($fullPath);
                if (!is_dir($dir)) {
                    mkdir($dir, 0755, true);
                }
                file_put_contents($fullPath, base64_decode($metadata['base64_data']));
            } else {
                abort(404, 'Asset not found on disk.');
            }
        }

        return response()->file($fullPath, [
            'Content-Type' => $evidence->mime_type ?: 'image/jpeg',
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    public function sitemap(Request $request, SeoService $seo): HttpResponse
    {
        return response($seo->generateSitemapXml($request->getSchemeAndHttpHost()), 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
        ]);
    }

    public function siteSitemap(Request $request, string $slug, SeoService $seo): HttpResponse
    {
        $project = BusinessProject::where('slug', $slug)
            ->where('is_published', true)
            ->firstOrFail();

        return response($seo->generateSitemapXml($request->getSchemeAndHttpHost(), $project), 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
        ]);
    }

    public function robots(Request $request, SeoService $seo): HttpResponse
    {
        return response($seo->generateRobotsTxt($request->getSchemeAndHttpHost()), 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
        ]);
    }
}
