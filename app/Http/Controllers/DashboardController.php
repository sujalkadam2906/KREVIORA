<?php

namespace App\Http\Controllers;

use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Services\WorkspaceService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request, WorkspaceService $workspaces): Response
    {
        $user = $request->user();
        $workspace = $workspaces->resolveCurrentWorkspace($user);

        $projectModels = $workspace->projects()
            ->withCount([
                'evidences',
                'facts',
                'facts as confirmed_facts_count' => fn ($query) => $query->where('user_confirmed', true),
                'facts as conflict_facts_count' => fn ($query) => $query->whereNotNull('conflict_with_id'),
            ])
            ->withSum('evidences', 'file_size')
            ->latest('updated_at')
            ->get();

        $projectIds = $projectModels->pluck('id');
        $projectNames = $projectModels->pluck('name', 'id');

        $projects = $projectModels->map(function ($project) {
            $themeSettings = is_array($project->theme_settings) ? $project->theme_settings : [];
            $isPublished = (bool) $project->is_published || $project->status === 'published';
            $publicUrl = ($isPublished && !empty($project->slug))
                ? route('sites.show', $project->slug)
                : null;

            return [
                'id' => $project->id,
                'name' => $project->name,
                'city' => $project->city,
                'category' => $project->category ?? 'Local business',
                'status' => $project->status,
                'kind' => $project->kind ?? 'cafe',
                'slug' => $project->slug,
                'is_published' => $isPublished,
                'public_url' => $publicUrl,
                'theme_id' => $themeSettings['theme'] ?? null,
                'evidences_count' => (int) ($project->evidences_count ?? 0),
                'facts_count' => (int) ($project->facts_count ?? 0),
                'confirmed_facts_count' => (int) ($project->confirmed_facts_count ?? 0),
                'conflict_facts_count' => (int) ($project->conflict_facts_count ?? 0),
                'updated' => $project->updated_at ? $project->updated_at->diffForHumans() : 'Recently',
                'updated_at_iso' => $project->updated_at ? $project->updated_at->toIso8601String() : null,
            ];
        })->values();

        $totalProjects = $projects->count();
        $publishedCount = $projects->where('status', 'published')->count();
        $needsReviewCount = $projects->where('status', 'needs_review')->count();
        $draftCount = $totalProjects - $publishedCount;

        $totalSources = (int) $projectModels->sum('evidences_count');
        $totalFacts = (int) $projectModels->sum('facts_count');
        $confirmedFacts = (int) $projectModels->sum('confirmed_facts_count');
        $totalConflicts = (int) $projectModels->sum('conflict_facts_count');
        $storageBytes = (int) $projectModels->sum(fn ($p) => (int) ($p->evidences_sum_file_size ?? 0));

        // Build strictly real recent activity scoped exclusively to this user's projects.
        $activityItems = collect();

        foreach ($projectModels->take(4) as $project) {
            if (!$project->updated_at) {
                continue;
            }
            if ($project->status === 'published') {
                $activityItems->push([
                    'id' => "pub-{$project->id}",
                    'type' => 'published',
                    'title' => $project->name,
                    'description' => 'Published website is live.',
                    'time' => $project->updated_at->diffForHumans(),
                    'timestamp' => $project->updated_at->getTimestamp(),
                ]);
            } else {
                $activityItems->push([
                    'id' => "proj-{$project->id}",
                    'type' => 'project',
                    'title' => $project->name,
                    'description' => $project->status === 'needs_review'
                        ? 'Project updated and awaiting fact review.'
                        : ($project->status === 'ready_to_edit'
                            ? 'Website draft generated and ready to edit.'
                            : 'Project draft updated.'),
                    'time' => $project->updated_at->diffForHumans(),
                    'timestamp' => $project->updated_at->getTimestamp(),
                ]);
            }
        }

        if ($projectIds->isNotEmpty()) {
            $recentEvidences = BusinessEvidence::whereIn('business_project_id', $projectIds)
                ->latest('created_at')
                ->take(3)
                ->get();

            foreach ($recentEvidences as $evidence) {
                $projectName = $projectNames->get($evidence->business_project_id, 'Project');
                $label = $evidence->file_name ?: ($evidence->source_url ?: 'Source material');
                $activityItems->push([
                    'id' => "ev-{$evidence->id}",
                    'type' => 'source',
                    'title' => $label,
                    'description' => "Added to {$projectName}.",
                    'time' => $evidence->created_at ? $evidence->created_at->diffForHumans() : 'Recently',
                    'timestamp' => $evidence->created_at ? $evidence->created_at->getTimestamp() : 0,
                ]);
            }

            $recentConflicts = BusinessFact::whereIn('business_project_id', $projectIds)
                ->whereNotNull('conflict_with_id')
                ->latest('updated_at')
                ->take(3)
                ->get();

            foreach ($recentConflicts as $fact) {
                $projectName = $projectNames->get($fact->business_project_id, 'Project');
                $factLabel = str_replace('_', ' ', (string) ($fact->fact_key ?: $fact->fact_type ?: 'fact'));
                $activityItems->push([
                    'id' => "conflict-{$fact->id}",
                    'type' => 'conflict',
                    'title' => $projectName,
                    'description' => "Conflict flagged for {$factLabel}.",
                    'time' => $fact->updated_at ? $fact->updated_at->diffForHumans() : 'Recently',
                    'timestamp' => $fact->updated_at ? $fact->updated_at->getTimestamp() : 0,
                ]);
            }
        }

        $activity = $activityItems
            ->sortByDesc('timestamp')
            ->take(5)
            ->map(fn ($item) => [
                'id' => $item['id'],
                'type' => $item['type'],
                'title' => $item['title'],
                'description' => $item['description'],
                'time' => $item['time'],
            ])
            ->values();

        return Inertia::render('Dashboard', [
            'projects' => $projects,
            'metrics' => [
                'total' => $totalProjects,
                'published' => $publishedCount,
                'needsReview' => $needsReviewCount,
                'draft' => $draftCount,
                'totalSources' => $totalSources,
                'totalFacts' => $totalFacts,
                'confirmedFacts' => $confirmedFacts,
                'totalConflicts' => $totalConflicts,
                'storageBytes' => $storageBytes,
            ],
            'activity' => $activity,
        ]);
    }
}
