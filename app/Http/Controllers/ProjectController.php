<?php

namespace App\Http\Controllers;

use App\Exceptions\EntitlementDeniedException;
use App\Exceptions\InsufficientCreditsException;
use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Models\BusinessProject;
use App\Models\CustomDomain;
use App\Models\SitePage;
use App\Models\Workspace;
use App\Services\BusinessIntelligenceService;
use App\Services\CreativeDirectionService;
use App\Services\CreditLedgerService;
use App\Services\DesignBlueprintSchema;
use App\Services\DocumentProcessingService;
use App\Services\DomainManagementService;
use App\Services\EntitlementService;
use App\Services\FactExtractionService;
use App\Services\GeminiService;
use App\Services\PublishingService;
use App\Services\SeoService;
use App\Services\SourceResearchService;
use App\Services\WebsiteGenerationService;
use App\Services\WebsiteValidationService;
use App\Services\WorkspaceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    protected const APP_MAX_FILE_KB = 10240; // 10 MB Laravel validation cap
    protected const APP_MAX_FILES = 40;

    protected const CANONICAL_THEMES = [
        'elegant-premium',
        'modern-minimal',
        'warm-classic',
        'bold-contemporary',
        'editorial-botanical',
        'industrial-precision',
        'tech-clean',
    ];

    protected function parseIniBytes(string $value): int
    {
        $trimmed = trim($value);
        if ($trimmed === '' || $trimmed === '-1') {
            return 0;
        }
        $unit = strtolower(substr($trimmed, -1));
        $number = (float) $trimmed;
        return match ($unit) {
            'g' => (int) ($number * 1024 * 1024 * 1024),
            'm' => (int) ($number * 1024 * 1024),
            'k' => (int) ($number * 1024),
            default => (int) $number,
        };
    }

    protected function formatBytesLabel(int $bytes): string
    {
        if ($bytes >= 1024 * 1024 * 1024) {
            return rtrim(rtrim(number_format($bytes / (1024 * 1024 * 1024), 1), '0'), '.') . ' GB';
        }
        if ($bytes >= 1024 * 1024) {
            return rtrim(rtrim(number_format($bytes / (1024 * 1024), 1), '0'), '.') . ' MB';
        }
        if ($bytes >= 1024) {
            return round($bytes / 1024) . ' KB';
        }
        return $bytes . ' B';
    }

    protected function getEffectiveUploadLimits(): array
    {
        $appMaxBytes = self::APP_MAX_FILE_KB * 1024;
        $phpUploadMax = $this->parseIniBytes((string) ini_get('upload_max_filesize'));
        $phpPostMax = $this->parseIniBytes((string) ini_get('post_max_size'));
        $phpMaxFiles = (int) ini_get('max_file_uploads');

        $effectiveFileBytes = $appMaxBytes;
        if ($phpUploadMax > 0) {
            $effectiveFileBytes = min($effectiveFileBytes, $phpUploadMax);
        }
        if ($phpPostMax > 0) {
            $effectiveFileBytes = min($effectiveFileBytes, $phpPostMax);
        }

        $effectiveMaxFiles = self::APP_MAX_FILES;
        if ($phpMaxFiles > 0) {
            $effectiveMaxFiles = min($effectiveMaxFiles, $phpMaxFiles);
        }

        return [
            'appMaxBytes' => $appMaxBytes,
            'appMaxLabel' => $this->formatBytesLabel($appMaxBytes),
            'effectiveMaxBytes' => $effectiveFileBytes,
            'effectiveMaxLabel' => $this->formatBytesLabel($effectiveFileBytes),
            'postMaxBytes' => $phpPostMax > 0 ? $phpPostMax : $appMaxBytes,
            'postMaxLabel' => $phpPostMax > 0 ? $this->formatBytesLabel($phpPostMax) : $this->formatBytesLabel($appMaxBytes),
            'maxFiles' => $effectiveMaxFiles,
            'isRuntimeConstrained' => $effectiveFileBytes < $appMaxBytes || $effectiveMaxFiles < self::APP_MAX_FILES,
            'allowedExtensions' => ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
        ];
    }

    protected function resolveCanonicalTheme(?string $requested, string $fallback = 'elegant-premium'): string
    {
        $clean = strtolower(trim((string) $requested));
        if ($clean !== '' && in_array($clean, self::CANONICAL_THEMES, true)) {
            return $clean;
        }
        return in_array($fallback, self::CANONICAL_THEMES, true) ? $fallback : 'elegant-premium';
    }

    protected function formatExistingEvidences(BusinessProject $project): array
    {
        return $project->evidences()
            ->latest('id')
            ->get()
            ->map(function ($ev) {
                // Never expose raw internal exception/cURL messages to the browser.
                $safeNote = match ($ev->status) {
                    'scanned_needs_ocr' => 'Scanned PDF — OCR required for text extraction.',
                    'corrupted_image' => 'Image could not be read.',
                    'failed' => $ev->file_type === 'url'
                        ? 'Unable to retrieve this link safely.'
                        : 'Source could not be processed.',
                    default => null,
                };

                return [
                    'id' => $ev->id,
                    'name' => $ev->file_name,
                    'type' => $ev->file_type,
                    'size' => $ev->file_size,
                    'status' => $ev->status,
                    'source_url' => $ev->source_url,
                    'has_text' => !empty($ev->extracted_text),
                    'note' => $safeNote,
                ];
            })
            ->values()
            ->toArray();
    }

    protected function linkValidationRules(SourceResearchService $sourceService): array
    {
        return [
            'nullable',
            'string',
            'max:1000',
            function ($attribute, $value, $fail) use ($sourceService) {
                if (!empty(trim((string) $value))) {
                    $normalized = $sourceService->normalizeUrl((string) $value);
                    $safety = $sourceService->validateUrlSafety($normalized);
                    if (!$safety['safe']) {
                        $fail("The link [{$value}] is invalid or unsafe: {$safety['reason']}");
                    }
                }
            },
        ];
    }

    protected function fileValidationRules(): array
    {
        return ['nullable', 'file', 'max:' . self::APP_MAX_FILE_KB, 'mimes:pdf,jpg,jpeg,png,webp'];
    }

    public function create(Request $request, WorkspaceService $workspaces, EntitlementService $entitlements): Response
    {
        $workspace = $workspaces->resolveCurrentWorkspace($request->user());

        return Inertia::render('Projects/Create', [
            'uploadLimits' => $this->getEffectiveUploadLimits(),
            'projectAllowance' => $entitlements->check($workspace, 'create_project'),
        ]);
    }

    public function store(
        Request $request,
        DocumentProcessingService $docService,
        SourceResearchService $sourceService,
        FactExtractionService $factService,
        WebsiteGenerationService $generationService,
        WorkspaceService $workspaces,
        EntitlementService $entitlements,
        CreditLedgerService $ledger
    ): RedirectResponse {
        $workspace = $workspaces->resolveCurrentWorkspace($request->user());

        try {
            $entitlements->assert($workspace, 'create_project');
        } catch (EntitlementDeniedException $e) {
            return back()->withErrors(['plan' => $e->getMessage()])->withInput();
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],
            'phone' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string', 'max:3000'],
            'onboarding_mode' => ['nullable', 'string', 'in:upload_first,guided_first,hybrid'],
            'profile_data' => ['nullable'],
            'preferred_theme' => ['nullable', 'string', 'max:60'],
            'links' => ['nullable', 'array', 'max:6'],
            'links.*' => $this->linkValidationRules($sourceService),
            'files' => ['nullable', 'array', 'max:' . self::APP_MAX_FILES],
            'files.*' => $this->fileValidationRules(),
        ]);

        $onboardingMode = $validated['onboarding_mode'] ?? 'hybrid';
        $profileData = $validated['profile_data'] ?? null;
        if (is_string($profileData)) {
            $profileData = json_decode($profileData, true) ?: null;
        }
        $preferredTheme = $this->resolveCanonicalTheme(
            $validated['preferred_theme'] ?? ($profileData['brand']['preferred_theme'] ?? null)
        );
        if (is_array($profileData)) {
            $profileData['brand'] = array_merge($profileData['brand'] ?? [], ['preferred_theme' => $preferredTheme]);
        }

        $baseSlug = Str::slug($validated['name']);
        $slug = $baseSlug ?: 'site';
        $counter = 1;
        while (BusinessProject::where('slug', $slug)->exists()) {
            $slug = ($baseSlug ?: 'site') . '-' . $counter;
            $counter++;
        }

        $warnings = [];

        $project = DB::transaction(function () use ($request, $workspace, $validated, $slug, $onboardingMode, $profileData, $preferredTheme, $docService, $sourceService, $factService, $generationService, &$warnings) {
            $links = array_values(array_map(
                fn ($l) => $sourceService->normalizeUrl((string) $l),
                array_filter(array_map('trim', $validated['links'] ?? []))
            ));

            $project = $request->user()->projects()->create([
                'workspace_id' => $workspace->id,
                'name' => $validated['name'],
                'city' => $validated['city'],
                'category' => $validated['category'] ?? 'Local business',
                'address' => $validated['address'] ?? null,
                'phone' => $validated['phone'] ?? null,
                'description' => $validated['description'] ?? null,
                'links' => $links,
                'status' => 'needs_review',
                'kind' => 'general',
                'onboarding_mode' => $onboardingMode,
                'profile_data' => $profileData,
                'slug' => $slug,
                'theme_settings' => [
                    'theme' => $preferredTheme,
                    'spacing' => 48,
                ],
                'sections_data' => null,
            ]);

            // 1. Sync intake baseline facts
            $factService->syncIntakeFacts($project);

            // 2. Sync rich guided/hybrid profile facts if provided
            if (!empty($profileData) && is_array($profileData)) {
                $factService->syncProfileFacts($project, $profileData, $onboardingMode);
            }

            // 3. Process uploaded evidence documents (PDFs, Images) with savepoint isolation
            if ($request->hasFile('files')) {
                foreach ($request->file('files') as $uploadedFile) {
                    if ($uploadedFile && $uploadedFile->isValid()) {
                        $originalName = $uploadedFile->getClientOriginalName();
                        try {
                            DB::transaction(function () use ($docService, $factService, $project, $uploadedFile, &$warnings, $originalName) {
                                $evidence = $docService->processUpload($project, $uploadedFile);
                                $factService->extractFromEvidence($evidence);
                                if ($evidence->status === 'scanned_needs_ocr') {
                                    $warnings[] = [
                                        'source' => $originalName,
                                        'type' => 'needs_ocr',
                                        'message' => "\"{$originalName}\" appears to be a scanned/image-only PDF and needs OCR before text facts can be extracted.",
                                    ];
                                } elseif ($evidence->status === 'corrupted_image') {
                                    $warnings[] = [
                                        'source' => $originalName,
                                        'type' => 'processing_failed',
                                        'message' => "\"{$originalName}\" could not be read as a valid image and was skipped.",
                                    ];
                                }
                            });
                        } catch (\InvalidArgumentException $e) {
                            Log::warning('Rejected optional evidence upload', [
                                'project_id' => $project->id,
                                'file' => $originalName,
                                'error' => $e->getMessage(),
                            ]);
                            $warnings[] = [
                                'source' => $originalName,
                                'type' => 'unsupported_file',
                                'message' => "\"{$originalName}\" could not be accepted. Please upload a valid PDF, JPG, PNG, or WEBP file within the size limit.",
                            ];
                        } catch (\Throwable $e) {
                            Log::warning('Skipped optional evidence upload due to processing error', [
                                'project_id' => $project->id,
                                'file' => $originalName,
                                'error' => $e->getMessage(),
                            ]);
                            $warnings[] = [
                                'source' => $originalName,
                                'type' => 'processing_failed',
                                'message' => "\"{$originalName}\" could not be processed right now. You can retry adding it from Edit Intake.",
                            ];
                        }
                    } elseif ($uploadedFile) {
                        $originalName = $uploadedFile->getClientOriginalName();
                        $warnings[] = [
                            'source' => $originalName,
                            'type' => 'upload_failed',
                            'message' => "\"{$originalName}\" failed to upload. It may exceed the server's file size limit.",
                        ];
                    }
                }
            }

            // 4. Process online presence links safely with SSRF protection and savepoint isolation
            foreach ($links as $link) {
                if (!empty($link)) {
                    try {
                        DB::transaction(function () use ($sourceService, $factService, $project, $link, &$warnings) {
                            $evidence = $sourceService->researchUrl($project, $link);
                            if ($evidence && $evidence->status === 'processed') {
                                $factService->extractFromEvidence($evidence);
                            } else {
                                $warnings[] = [
                                    'source' => $link,
                                    'type' => 'url_failed',
                                    'message' => "We could not read content from {$link}. Your project was still created.",
                                ];
                            }
                        });
                    } catch (\Throwable $e) {
                        Log::warning('Skipped optional online source due to research error', [
                            'project_id' => $project->id,
                            'url' => $link,
                            'error' => $e->getMessage(),
                        ]);
                        $warnings[] = [
                            'source' => $link,
                            'type' => 'url_failed',
                            'message' => "We could not retrieve {$link} right now. Your project was still created.",
                        ];
                    }
                }
            }

            // Pre-seed grounded sections deterministically (fast, reliable intake creation)
            $project->sections_data = $generationService->generateBaselineWebsite($project);
            $project->save();

            return $project;
        });

        $redirect = redirect()->route('projects.review', $project->id);
        if (!empty($warnings)) {
            $redirect->with('warnings', $warnings);
        }
        return $redirect;
    }

    public function editIntake(Request $request, BusinessProject $project): Response
    {
        $this->authorizeOwner($request, $project, 'view');

        $themeSettings = is_array($project->theme_settings) ? $project->theme_settings : [];
        $profileData = is_array($project->profile_data) ? $project->profile_data : [];
        $preferredTheme = $this->resolveCanonicalTheme(
            $themeSettings['theme'] ?? ($profileData['brand']['preferred_theme'] ?? null)
        );
        $profileData['brand'] = array_merge($profileData['brand'] ?? [], ['preferred_theme' => $preferredTheme]);

        return Inertia::render('Projects/Create', [
            'project' => [
                'id' => $project->id,
                'name' => $project->name,
                'city' => $project->city,
                'category' => $project->category === 'Local business' ? '' : ($project->category ?? ''),
                'address' => $project->address ?? '',
                'phone' => $project->phone ?? '',
                'description' => $project->description ?? '',
                'links' => !empty($project->links) ? $project->links : [''],
                'status' => $project->status,
                'onboarding_mode' => $project->onboarding_mode ?? 'hybrid',
                'profile_data' => $profileData,
                'theme_settings' => [
                    ...$themeSettings,
                    'theme' => $preferredTheme,
                ],
            ],
            'existingFiles' => $this->formatExistingEvidences($project),
            'uploadLimits' => $this->getEffectiveUploadLimits(),
            'isEditing' => true,
        ]);
    }

    public function saveDraft(
        Request $request,
        DocumentProcessingService $docService,
        SourceResearchService $sourceService,
        FactExtractionService $factService,
        WorkspaceService $workspaces,
        EntitlementService $entitlements
    ): JsonResponse {
        $validated = $request->validate([
            'project_id' => ['nullable', 'integer'],
            'id' => ['nullable', 'integer'],
            'name' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],
            'phone' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string', 'max:3000'],
            'onboarding_mode' => ['nullable', 'string', 'in:upload_first,guided_first,hybrid'],
            'preferred_theme' => ['nullable', 'string', 'max:60'],
            'profile_data' => ['nullable'],
            'links' => ['nullable', 'array'],
            'links.*' => $this->linkValidationRules($sourceService),
            'files' => ['nullable', 'array', 'max:' . self::APP_MAX_FILES],
            'files.*' => $this->fileValidationRules(),
        ]);

        $user = $request->user();
        $projectId = $validated['project_id'] ?? $validated['id'] ?? null;

        $project = null;
        if ($projectId) {
            $project = BusinessProject::find($projectId);
            if (!$project) {
                return response()->json([
                    'success' => false,
                    'message' => 'Draft project could not be found. Please refresh and try again.',
                ], 404);
            }
            $this->authorizeOwner($request, $project);
        }

        $name = trim((string) ($validated['name'] ?? ''));
        $city = trim((string) ($validated['city'] ?? ''));
        $onboardingMode = $validated['onboarding_mode'] ?? 'hybrid';
        $rawProfile = $validated['profile_data'] ?? null;
        $profileData = is_string($rawProfile) ? json_decode($rawProfile, true) : (is_array($rawProfile) ? $rawProfile : null);
        $preferredTheme = $this->resolveCanonicalTheme(
            $validated['preferred_theme'] ?? ($profileData['brand']['preferred_theme'] ?? ($project?->theme_settings['theme'] ?? null))
        );
        if (is_array($profileData)) {
            $profileData['brand'] = array_merge($profileData['brand'] ?? [], ['preferred_theme' => $preferredTheme]);
        }

        $cleanLinks = $request->has('links')
            ? array_values(array_map(
                fn ($l) => $sourceService->normalizeUrl((string) $l),
                array_filter(array_map('trim', $validated['links'] ?? []), fn ($l) => $l !== '')
            ))
            : null;

        if (!$project) {
            $workspace = $workspaces->resolveCurrentWorkspace($user);
            try {
                $entitlements->assert($workspace, 'create_project');
            } catch (EntitlementDeniedException $e) {
                return response()->json([
                    'success' => false,
                    'message' => $e->getMessage(),
                ], 403);
            }

            $baseSlug = Str::slug($name ?: 'draft-' . Str::random(6));
            $slug = $baseSlug ?: ('draft-' . Str::random(6));
            $counter = 1;
            while (BusinessProject::where('slug', $slug)->exists()) {
                $slug = "{$baseSlug}-{$counter}";
                $counter++;
            }

            $project = BusinessProject::create([
                'user_id' => $user->id,
                'workspace_id' => $workspace->id,
                'name' => $name ?: 'Untitled Draft',
                'city' => $city ?: 'Unspecified',
                'category' => $validated['category'] ?? null,
                'address' => $validated['address'] ?? null,
                'phone' => $validated['phone'] ?? null,
                'description' => $validated['description'] ?? null,
                'links' => $cleanLinks ?? [],
                'status' => 'draft',
                'kind' => 'general',
                'onboarding_mode' => $onboardingMode,
                'profile_data' => $profileData,
                'slug' => $slug,
                'theme_settings' => [
                    'theme' => $preferredTheme,
                    'spacing' => 48,
                ],
            ]);
        } else {
            $existingSettings = is_array($project->theme_settings) ? $project->theme_settings : [];
            $existingSettings['theme'] = $preferredTheme;

            $project->fill([
                'name' => $name !== '' ? $name : $project->name,
                'city' => $city !== '' ? $city : $project->city,
                'category' => array_key_exists('category', $validated) ? $validated['category'] : $project->category,
                'address' => array_key_exists('address', $validated) ? $validated['address'] : $project->address,
                'phone' => array_key_exists('phone', $validated) ? $validated['phone'] : $project->phone,
                'description' => array_key_exists('description', $validated) ? $validated['description'] : $project->description,
                'onboarding_mode' => $onboardingMode,
                'profile_data' => $profileData ?? $project->profile_data,
                'theme_settings' => $existingSettings,
            ]);

            if ($cleanLinks !== null) {
                $project->links = $cleanLinks;
            }

            $project->save();
        }

        $warnings = [];

        // Process any uploaded files attached to the draft with explicit warning reporting
        if ($request->hasFile('files')) {
            foreach ($request->file('files') as $uploadedFile) {
                if ($uploadedFile && $uploadedFile->isValid()) {
                    $originalName = $uploadedFile->getClientOriginalName();
                    try {
                        DB::transaction(function () use ($docService, $factService, $project, $uploadedFile, &$warnings, $originalName) {
                            $evidence = $docService->processUpload($project, $uploadedFile);
                            $factService->extractFromEvidence($evidence);
                            if ($evidence->status === 'scanned_needs_ocr') {
                                $warnings[] = [
                                    'source' => $originalName,
                                    'type' => 'needs_ocr',
                                    'message' => "\"{$originalName}\" appears to be a scanned/image-only PDF and needs OCR for text extraction.",
                                ];
                            } elseif ($evidence->status === 'corrupted_image') {
                                $warnings[] = [
                                    'source' => $originalName,
                                    'type' => 'processing_failed',
                                    'message' => "\"{$originalName}\" could not be read as a valid image and was skipped.",
                                ];
                            }
                        });
                    } catch (\Throwable $e) {
                        Log::warning('Draft evidence upload failed', [
                            'project_id' => $project->id,
                            'file' => $originalName,
                            'error' => $e->getMessage(),
                        ]);
                        $warnings[] = [
                            'source' => $originalName,
                            'type' => 'processing_failed',
                            'message' => "\"{$originalName}\" could not be processed. Please verify the file and try again.",
                        ];
                    }
                } elseif ($uploadedFile) {
                    $originalName = $uploadedFile->getClientOriginalName();
                    $warnings[] = [
                        'source' => $originalName,
                        'type' => 'upload_failed',
                        'message' => "\"{$originalName}\" failed to upload. Check file size limits.",
                    ];
                }
            }
        }

        // Sync baseline facts
        $factService->syncIntakeFacts($project);

        if (!empty($profileData) && is_array($profileData)) {
            $factService->syncProfileFacts($project, $profileData, $onboardingMode);
        }

        return response()->json([
            'success' => true,
            'project_id' => $project->id,
            'message' => empty($warnings)
                ? 'Draft saved successfully.'
                : 'Draft saved with source warnings.',
            'saved_at' => now()->format('H:i:s'),
            'existingFiles' => $this->formatExistingEvidences($project),
            'warnings' => $warnings,
            'preferred_theme' => $preferredTheme,
        ]);
    }

    public function updateIntake(
        Request $request,
        BusinessProject $project,
        DocumentProcessingService $docService,
        SourceResearchService $sourceService,
        FactExtractionService $factService,
        WebsiteGenerationService $generationService
    ): RedirectResponse {
        $this->authorizeOwner($request, $project);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],
            'phone' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string', 'max:3000'],
            'onboarding_mode' => ['nullable', 'string', 'in:upload_first,guided_first,hybrid'],
            'preferred_theme' => ['nullable', 'string', 'max:60'],
            'profile_data' => ['nullable'],
            'links' => ['nullable', 'array'],
            'links.*' => $this->linkValidationRules($sourceService),
            'files' => ['nullable', 'array', 'max:' . self::APP_MAX_FILES],
            'files.*' => $this->fileValidationRules(),
        ]);

        $warnings = [];

        DB::transaction(function () use ($request, $project, $validated, $docService, $sourceService, $factService, &$warnings) {
            $links = array_values(array_map(
                fn ($l) => $sourceService->normalizeUrl((string) $l),
                array_filter(array_map('trim', $validated['links'] ?? []))
            ));
            $onboardingMode = $validated['onboarding_mode'] ?? $project->onboarding_mode ?? 'hybrid';
            $rawProfile = $validated['profile_data'] ?? null;
            $profileData = is_string($rawProfile) ? json_decode($rawProfile, true) : (is_array($rawProfile) ? $rawProfile : $project->profile_data);

            $themeSettings = is_array($project->theme_settings) ? $project->theme_settings : [];
            $preferredTheme = $this->resolveCanonicalTheme(
                $validated['preferred_theme'] ?? ($profileData['brand']['preferred_theme'] ?? ($themeSettings['theme'] ?? null))
            );
            $themeSettings['theme'] = $preferredTheme;
            if (is_array($profileData)) {
                $profileData['brand'] = array_merge($profileData['brand'] ?? [], ['preferred_theme' => $preferredTheme]);
            }

            $project->update([
                'name' => $validated['name'],
                'city' => $validated['city'],
                'category' => $validated['category'] ?? null,
                'address' => $validated['address'] ?? null,
                'phone' => $validated['phone'] ?? null,
                'description' => $validated['description'] ?? null,
                'onboarding_mode' => $onboardingMode,
                'profile_data' => $profileData,
                'theme_settings' => $themeSettings,
                'links' => $links,
            ]);

            // Sync intake facts on existing project
            $factService->syncIntakeFacts($project);

            if (!empty($profileData) && is_array($profileData)) {
                $factService->syncProfileFacts($project, $profileData, $onboardingMode);
            }

            // Process any newly uploaded files with savepoint isolation
            if ($request->hasFile('files')) {
                foreach ($request->file('files') as $uploadedFile) {
                    if ($uploadedFile && $uploadedFile->isValid()) {
                        $originalName = $uploadedFile->getClientOriginalName();
                        try {
                            DB::transaction(function () use ($docService, $factService, $project, $uploadedFile, &$warnings, $originalName) {
                                $evidence = $docService->processUpload($project, $uploadedFile);
                                $factService->extractFromEvidence($evidence);
                                if ($evidence->status === 'scanned_needs_ocr') {
                                    $warnings[] = [
                                        'source' => $originalName,
                                        'type' => 'needs_ocr',
                                        'message' => "\"{$originalName}\" appears to be a scanned/image-only PDF and needs OCR before text facts can be extracted.",
                                    ];
                                } elseif ($evidence->status === 'corrupted_image') {
                                    $warnings[] = [
                                        'source' => $originalName,
                                        'type' => 'processing_failed',
                                        'message' => "\"{$originalName}\" could not be read as a valid image and was skipped.",
                                    ];
                                }
                            });
                        } catch (\Throwable $e) {
                            Log::warning('Optional upload failed during updateIntake', [
                                'project_id' => $project->id,
                                'file' => $originalName,
                                'error' => $e->getMessage(),
                            ]);
                            $warnings[] = [
                                'source' => $originalName,
                                'type' => 'processing_failed',
                                'message' => "\"{$originalName}\" could not be processed. Other saved files remain intact.",
                            ];
                        }
                    }
                }
            }

            // Process any new or updated online presence links
            foreach ($links as $link) {
                if (!empty($link)) {
                    $alreadyFetched = $project->evidences()->where('source_url', $link)->exists();
                    if (!$alreadyFetched) {
                        try {
                            DB::transaction(function () use ($sourceService, $factService, $project, $link, &$warnings) {
                                $evidence = $sourceService->researchUrl($project, $link);
                                if ($evidence && $evidence->status === 'processed') {
                                    $factService->extractFromEvidence($evidence);
                                } else {
                                    $warnings[] = [
                                        'source' => $link,
                                        'type' => 'url_failed',
                                        'message' => "We could not read content from {$link}. Existing project data was preserved.",
                                    ];
                                }
                            });
                        } catch (\Throwable $e) {
                            Log::warning('Optional URL research failed during updateIntake', [
                                'project_id' => $project->id,
                                'url' => $link,
                                'error' => $e->getMessage(),
                            ]);
                            $warnings[] = [
                                'source' => $link,
                                'type' => 'url_failed',
                                'message' => "We could not retrieve {$link} right now. Existing project data was preserved.",
                            ];
                        }
                    }
                }
            }
        });

        $redirect = redirect()->route('projects.review', $project->id);
        if (!empty($warnings)) {
            $redirect->with('warnings', $warnings);
        }
        return $redirect;
    }

    public function review(
        Request $request,
        BusinessProject $project,
        FactExtractionService $factService,
        BusinessIntelligenceService $intelligenceService
    ): Response {
        $this->authorizeOwner($request, $project, 'view');

        $project->load(['facts.evidence', 'facts.conflictingFact', 'evidences']);

        $facts = $project->facts
            ->sortBy('id')
            ->values()
            ->map(function ($f) use ($intelligenceService) {
                return [
                    'id' => $f->id,
                    'type' => $f->fact_type,
                    'key' => $f->fact_key,
                    'value' => $f->fact_value,
                    'source' => $f->source_label,
                    'provenance' => $intelligenceService->classifyProvenance($f),
                    'status' => $f->status,
                    'confidence' => $f->confidence,
                    'conflict_with_id' => $f->conflict_with_id,
                    'conflict_explanation' => $f->conflict_explanation,
                    'user_confirmed' => (bool) $f->user_confirmed,
                    'evidence_id' => $f->business_evidence_id,
                    'updated_at' => $f->updated_at?->diffForHumans(),
                ];
            })
            ->values();

        $evidences = $project->evidences
            ->map(function ($e) {
                $meta = is_array($e->metadata) ? $e->metadata : [];
                return [
                    'id' => $e->id,
                    'file_name' => $e->file_name,
                    'file_type' => $e->file_type,
                    'file_size' => $e->file_size,
                    'source_url' => $e->source_url,
                    'status' => $e->status,
                    'has_text' => !empty($e->extracted_text),
                    'created_at' => $e->created_at?->toDateString(),
                    'note' => match ($e->status) {
                        'scanned_needs_ocr' => 'Scanned PDF — OCR required for text extraction.',
                        'corrupted_image' => 'Image could not be read.',
                        'failed' => $e->file_type === 'url' ? 'Unable to retrieve this link safely.' : 'Source could not be processed.',
                        default => null,
                    },
                    'category' => $meta['category'] ?? null,
                ];
            })
            ->values();

        $hasConflicts = $facts->where('status', 'conflicting')->isNotEmpty();
        $missingAnalysis = $factService->analyzeMissingAndConflicts($project);

        return Inertia::render('Projects/Review', [
            'project' => $project,
            'facts' => $facts,
            'evidences' => $evidences,
            'hasConflicts' => $hasConflicts,
            'missingAnalysis' => $missingAnalysis,
            'profileData' => $project->profile_data,
            'onboardingMode' => $project->onboarding_mode ?? 'hybrid',
            'structuredProfile' => $intelligenceService->buildStructuredProfile($project),
            'assetInventory' => $intelligenceService->buildAssetInventory($project),
            'researchBoundary' => $intelligenceService->buildResearchBoundary($project),
            'designHandoff' => $intelligenceService->buildDesignIntelligenceHandoff($project, $missingAnalysis),
        ]);
    }

    public function storeFact(Request $request, BusinessProject $project): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $validated = $request->validate([
            'fact_type' => ['required', 'string', 'in:identity,description,service,product,pricing,contact,location,schedule,brand,objective'],
            'fact_key' => ['required', 'string', 'max:80'],
            'fact_value' => ['required', 'string', 'max:1500'],
        ]);

        $cleanKey = Str::slug($validated['fact_key'], '_') ?: 'custom_fact';

        BusinessFact::create([
            'business_project_id' => $project->id,
            'fact_type' => $validated['fact_type'],
            'fact_key' => $cleanKey,
            'fact_value' => trim($validated['fact_value']),
            'source_label' => 'Direct Owner Entry',
            'status' => 'confirmed',
            'confidence' => null,
            'user_confirmed' => true,
        ]);

        return back()->with('success', 'Fact added and confirmed.');
    }

    public function updateFact(Request $request, BusinessProject $project, BusinessFact $fact): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        if ($fact->business_project_id !== $project->id) {
            abort(403);
        }

        $validated = $request->validate([
            'fact_value' => ['nullable', 'string', 'max:1500'],
            'status' => ['nullable', 'in:confirmed,needs_review,rejected'],
        ]);

        if (array_key_exists('fact_value', $validated) && $validated['fact_value'] !== null && trim($validated['fact_value']) !== '') {
            $fact->fact_value = trim($validated['fact_value']);
        }

        if (!empty($validated['status'])) {
            $fact->status = $validated['status'];
            $fact->user_confirmed = $validated['status'] === 'confirmed';
            if ($validated['status'] === 'confirmed') {
                $fact->conflict_with_id = null;
                $fact->conflict_explanation = null;
            }
        }

        $fact->save();

        return back()->with('success', 'Fact updated.');
    }

    public function resolveFact(Request $request, BusinessProject $project, BusinessFact $fact, FactExtractionService $factService): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        if ($fact->business_project_id !== $project->id) {
            abort(403);
        }

        $validated = $request->validate([
            'action' => ['required', 'in:confirm,reject'],
            'edited_value' => ['nullable', 'string', 'max:500'],
        ]);

        if ($validated['action'] === 'confirm') {
            $factService->resolveConflict($fact, $validated['edited_value'] ?? null);
        } else {
            $fact->status = 'rejected';
            $fact->save();
        }

        return back()->with('success', 'Fact status updated.');
    }

    public function destroyEvidence(Request $request, BusinessProject $project, BusinessEvidence $evidence): RedirectResponse|JsonResponse
    {
        $this->authorizeOwner($request, $project);

        if ($evidence->business_project_id !== $project->id) {
            abort(403);
        }

        if ($evidence->file_path && Storage::disk('local')->exists($evidence->file_path)) {
            Storage::disk('local')->delete($evidence->file_path);
        }

        // Delete associated facts extracted specifically from this evidence
        BusinessFact::where('business_evidence_id', $evidence->id)->delete();
        $evidence->delete();

        if ($request->expectsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Evidence source removed.',
                'existingFiles' => $this->formatExistingEvidences($project),
            ]);
        }

        return back()->with('success', 'Evidence source removed.');
    }

    public function confirmFacts(Request $request, BusinessProject $project, FactExtractionService $factService): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $validated = $request->validate([
            'phone' => ['nullable', 'string', 'max:50'],
            'operating_hours' => ['nullable', 'string', 'max:150'],
            'weekend_hours' => ['nullable', 'string', 'max:150'],
            'theme' => ['nullable', 'string', 'max:50'],
            'theme_settings' => ['nullable', 'array'],
        ]);

        if (!empty($validated['theme'])) {
            $settings = $project->theme_settings ?? [];
            $settings['theme'] = $validated['theme'];
            $settings['user_customized'] = true;
            $project->theme_settings = $settings;
        } elseif (!empty($validated['theme_settings'])) {
            $project->theme_settings = $validated['theme_settings'];
        }

        if (!empty($validated['phone'])) {
            $project->phone = $validated['phone'];
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'phone'],
                [
                    'fact_type' => 'contact',
                    'fact_value' => $validated['phone'],
                    'source_label' => 'Owner Confirmed Phone',
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        $hours = $validated['operating_hours'] ?? $validated['weekend_hours'] ?? null;
        if ($hours) {
            $sections = $project->sections_data ?? [];
            $sections['operating_hours'] = $hours;
            $project->sections_data = $sections;

            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'operating_hours'],
                [
                    'fact_type' => 'schedule',
                    'fact_value' => $hours,
                    'source_label' => 'Owner Confirmed Schedule',
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        $project->status = 'ready_to_edit';
        $project->save();

        return redirect()->route('projects.generation', $project->id);
    }

    public function generation(Request $request, BusinessProject $project): Response
    {
        $this->authorizeOwner($request, $project, 'view');

        return Inertia::render('Projects/Generation', [
            'project' => $project,
        ]);
    }

    public function generateSite(
        Request $request,
        BusinessProject $project,
        WebsiteGenerationService $generationService,
        WorkspaceService $workspaces,
        EntitlementService $entitlements,
        CreditLedgerService $ledger
    ): RedirectResponse {
        $this->authorizeOwner($request, $project, 'edit');

        $workspace = $project->workspace ?? $workspaces->resolveCurrentWorkspace($request->user());

        try {
            $entitlements->assert($workspace, 'ai_generation');
            $idempotencyKey = (string) ($request->input('idempotency_key') ?: 'gen:' . $workspace->id . ':' . $project->id . ':' . Str::uuid());
            $reservation = $ledger->reserve(
                $workspace,
                'website_generation',
                $idempotencyKey,
                $request->user(),
                $project
            );
        } catch (EntitlementDeniedException|InsufficientCreditsException $e) {
            return back()->withErrors(['generation' => $e->getMessage()]);
        }

        // Preserve snapshot of existing data so a generation failure never overwrites valid content.
        $previousSectionsData = $project->sections_data;

        try {
            $generated = $generationService->generateWebsite($project);

            // generateWebsite() always returns an array (deterministic fallback when AI fails).
            // An empty or missing 'sections' key indicates a catastrophic internal failure.
            if (empty($generated) || !isset($generated['sections'])) {
                throw new \RuntimeException('Website generation returned unexpected empty result.');
            }

            $project->sections_data = $generated;
            if (!DesignBlueprintSchema::isOwnerCustomized($project->theme_settings) && !empty($generated['blueprint'])) {
                $project->theme_settings = array_merge(
                    CreativeDirectionService::recommendedThemeSettings($generated['blueprint']),
                    ['user_customized' => false]
                );
            }
            $project->status = 'ready_to_edit';
            $project->save();

            $ledger->settle($reservation, [
                'engine' => $generated['engine'] ?? 'deterministic',
            ]);

            return redirect()->route('projects.editor', $project->id);
        } catch (\Throwable $e) {
            $ledger->release($reservation, 'generation_failed');
            Log::error('Website generation failed for project ' . $project->id . ': ' . $e->getMessage());

            // Restore previous data — never leave the project in a broken state.
            if ($previousSectionsData !== null) {
                $project->sections_data = $previousSectionsData;
                $project->save();
            }

            return back()->withErrors([
                'generation' => 'Website generation failed: ' . $e->getMessage()
                    . ' Any reserved credits were refunded and your existing project data has been preserved.',
            ]);
        }
    }

    public function editor(
        Request $request,
        BusinessProject $project,
        BusinessIntelligenceService $intelligenceService,
        WebsiteValidationService $validator,
        PublishingService $publishing
    ): Response {
        $this->authorizeOwner($request, $project, 'view');

        $imageAssets = $project->evidences()
            ->where('file_type', 'image')
            ->get()
            ->filter(fn ($ev) => ($ev->metadata['is_usable'] ?? true) !== false)
            ->map(function ($ev) use ($project) {
                return [
                    'id' => $ev->id,
                    'file_name' => $ev->file_name,
                    'title' => $ev->metadata['label'] ?? ucwords(str_replace(['_', '-'], ' ', pathinfo($ev->file_name, PATHINFO_FILENAME))),
                    'url' => route('sites.asset', [$project->slug, $ev->id]),
                    'category' => $ev->metadata['category'] ?? 'gallery_photo',
                    'sub_category' => $ev->metadata['sub_category'] ?? null,
                    'quality_score' => $ev->metadata['quality_score'] ?? 0.80,
                    'page' => $ev->metadata['page'] ?? null,
                    'width' => $ev->metadata['width'] ?? null,
                    'height' => $ev->metadata['height'] ?? null,
                    'is_pdf_embedded' => !empty($ev->metadata['is_pdf_embedded']),
                ];
            })
            ->values()
            ->toArray();

        $sectionsData = is_array($project->sections_data) ? $project->sections_data : [];
        $qualityReport = $validator->evaluateQuality($sectionsData, $project);
        $pages = $publishing->ensureProjectPages($project)
            ->map(fn (SitePage $p) => $publishing->serializePage($p))
            ->values()
            ->all();

        return Inertia::render('Projects/Editor', [
            'project' => $project,
            'pages' => $pages,
            'image_assets' => $imageAssets,
            'assetInventory' => $intelligenceService->buildAssetInventory($project),
            'qualityReport' => $qualityReport,
            'factsCount' => $project->facts()->where('status', 'confirmed')->count(),
            'aiConfigured' => app(GeminiService::class)->isConfigured(),
        ]);
    }

    public function uploadImage(Request $request, BusinessProject $project, DocumentProcessingService $docService): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $request->validate([
            'image' => ['required', 'file', 'image', 'max:10240', 'mimes:jpg,jpeg,png,webp'],
            'category' => ['nullable', 'string', 'max:50'],
        ]);

        $uploaded = $request->file('image');
        $evidence = $docService->processUpload($project, $uploaded);

        if ($evidence && !empty($request->input('category'))) {
            $metadata = $evidence->metadata ?? [];
            $metadata['category'] = $request->input('category');
            $evidence->metadata = $metadata;
            $evidence->save();
        }

        return back()->with('success', 'Image uploaded successfully.');
    }

    public function destroyImage(Request $request, BusinessProject $project, BusinessEvidence $evidence): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        if ($evidence->business_project_id !== $project->id) {
            abort(403);
        }

        if ($evidence->file_path && Storage::disk('local')->exists($evidence->file_path)) {
            Storage::disk('local')->delete($evidence->file_path);
        }
        $evidence->delete();

        return back()->with('success', 'Image removed.');
    }

    public function updateSections(
        Request $request,
        BusinessProject $project,
        WebsiteValidationService $validator,
        PublishingService $publishing
    ): RedirectResponse|JsonResponse {
        $this->authorizeOwner($request, $project);

        $validated = $request->validate([
            'sections_data' => ['nullable', 'array'],
            'theme_settings' => ['nullable', 'array'],
            'theme' => ['nullable', 'string', 'max:50'],
        ]);

        if (isset($validated['sections_data'])) {
            $project->sections_data = $validated['sections_data'];
        }

        $themeSettings = $project->theme_settings ?? [];
        if (isset($validated['theme_settings'])) {
            $themeSettings = array_merge($themeSettings, $validated['theme_settings']);
        }
        if (!empty($validated['theme'])) {
            $themeSettings['theme'] = $validated['theme'];
        }
        if (isset($validated['theme_settings']) || !empty($validated['theme'])) {
            $themeSettings['user_customized'] = true;
            $project->theme_settings = $themeSettings;
        }

        $project->save();

        $syncedPages = null;
        if (!empty($validated['sections_data']['pages']) && is_array($validated['sections_data']['pages'])) {
            $syncedPages = $publishing->syncPagesFromPayload($project, $validated['sections_data']['pages'])
                ->map(fn (SitePage $p) => $publishing->serializePage($p))
                ->values()
                ->all();
        }

        $qualityReport = $validator->evaluateQuality(is_array($project->sections_data) ? $project->sections_data : [], $project);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Changes saved.',
                'theme_settings' => $project->theme_settings,
                'qualityReport' => $qualityReport,
                'pages' => $syncedPages,
            ]);
        }

        return back()->with('success', 'Changes saved.');
    }

    public function regenerateSection(
        Request $request,
        BusinessProject $project,
        GeminiService $gemini,
        WebsiteGenerationService $generationService,
        WebsiteValidationService $validator,
        WorkspaceService $workspaces,
        EntitlementService $entitlements,
        CreditLedgerService $ledger
    ): JsonResponse {
        $this->authorizeOwner($request, $project, 'edit');

        $validated = $request->validate([
            'section_name' => ['required', 'string', 'max:100'],
            'prompt' => ['required', 'string', 'max:500'],
            'target_element' => ['nullable', 'string', 'max:60'],
            'current_sections_data' => ['nullable', 'array'],
            'idempotency_key' => ['nullable', 'string', 'max:150'],
        ]);

        $workspace = $project->workspace ?? $workspaces->resolveCurrentWorkspace($request->user());

        try {
            $entitlements->assert($workspace, 'ai_generation');
            $idempotencyKey = (string) ($validated['idempotency_key'] ?? ('regen:' . $workspace->id . ':' . $project->id . ':' . Str::uuid()));
            $reservation = $ledger->reserve(
                $workspace,
                'section_regeneration',
                $idempotencyKey,
                $request->user(),
                $project,
                null,
                ['section_name' => $validated['section_name']]
            );
        } catch (EntitlementDeniedException $e) {
            return response()->json([
                'success' => false,
                'code' => 'entitlement_denied',
                'message' => $e->getMessage(),
            ], 403);
        } catch (InsufficientCreditsException $e) {
            return response()->json([
                'success' => false,
                'code' => 'insufficient_credits',
                'message' => $e->getMessage(),
            ], 402);
        }

        $started = microtime(true);
        $gemini->resetTelemetry();

        try {
            $facts = $generationService->collectConfirmedFacts($project);
            $currentSections = $validated['current_sections_data'] ?? $project->sections_data ?? [];

            $updated = $gemini->regenerateSection(
                $validated['section_name'],
                $currentSections,
                $facts,
                $validated['prompt'],
                $validated['target_element'] ?? null
            );

            $repaired = $validator->validateAndRepair($updated, $project);
            $cleanSections = $repaired['data'];

            $project->sections_data = $cleanSections;
            $project->save();

            $telemetry = $gemini->getSessionTelemetry();
            $ledger->settle($reservation, [
                'section_name' => $validated['section_name'],
                'ai_used' => $gemini->isConfigured(),
                'total_tokens' => $telemetry['total_tokens'] ?? 0,
            ]);

            return response()->json([
                'success' => true,
                'sections_data' => $cleanSections,
                'qualityReport' => $validator->evaluateQuality($cleanSections, $project),
                'ai_used' => $gemini->isConfigured(),
                'duration_ms' => (int) round((microtime(true) - $started) * 1000),
                'ai_usage' => $telemetry,
                'suggestion' => "Applied update to {$validated['section_name']}. You can undo anytime.",
            ]);
        } catch (\Throwable $e) {
            $ledger->release($reservation, 'section_regeneration_failed');
            throw $e;
        }
    }

    public function publish(
        Request $request,
        BusinessProject $project,
        PublishingService $publishing,
        DomainManagementService $domainService
    ): Response {
        $this->authorizeOwner($request, $project, 'view');

        $pages = $publishing->ensureProjectPages($project)
            ->map(fn (SitePage $p) => $publishing->serializePage($p))
            ->values()
            ->all();

        $readiness = $publishing->evaluateReadiness($project);

        $domains = $project->customDomains()
            ->get()
            ->map(fn (CustomDomain $d) => $domainService->serializeDomain($d))
            ->values()
            ->all();

        $imageAssets = $project->evidences()
            ->where('file_type', 'image')
            ->get()
            ->filter(fn ($ev) => ($ev->metadata['is_usable'] ?? true) !== false)
            ->map(fn ($ev) => [
                'id' => $ev->id,
                'title' => $ev->metadata['label'] ?? $ev->file_name,
                'url' => route('sites.asset', [$project->slug, $ev->id]),
                'category' => $ev->metadata['category'] ?? 'gallery',
            ])
            ->values()
            ->all();

        return Inertia::render('Projects/Publish', [
            'project' => [
                'id' => $project->id,
                'name' => $project->name,
                'city' => $project->city,
                'category' => $project->category,
                'slug' => $project->slug,
                'is_published' => (bool) $project->is_published,
                'published_at' => $project->published_at?->toDayDateTimeString(),
                'status' => $project->status,
                'kind' => $project->kind,
                'theme_settings' => $project->theme_settings,
                'default_seo' => $project->default_seo,
            ],
            'pages' => $pages,
            'readiness' => $readiness,
            'domains' => $domains,
            'imageAssets' => $imageAssets,
            'publicUrl' => $publishing->publicSiteUrl($project),
            'fallbackPathUrl' => route('sites.show', $project->slug),
            'sitemapUrl' => route('sites.sitemap', $project->slug),
            'slugRedirects' => $project->slugRedirects()->get(['old_slug', 'new_slug'])->toArray(),
            'platformConfig' => [
                'public_base_domain' => config('kreviora.public_base_domain'),
                'subdomain_routing_enabled' => (bool) config('kreviora.subdomain_routing_enabled'),
                'dns_cname_target' => config('kreviora.dns_cname_target'),
                'dns_a_record' => config('kreviora.dns_a_record'),
                'custom_domain_ssl_managed' => (bool) config('kreviora.custom_domain_ssl_managed'),
            ],
        ]);
    }

    public function publishSite(
        Request $request,
        BusinessProject $project,
        PublishingService $publishing,
        WorkspaceService $workspaces,
        EntitlementService $entitlements
    ): RedirectResponse {
        $this->authorizeOwner($request, $project, 'publish');

        $workspace = $project->workspace ?? $workspaces->resolveCurrentWorkspace($request->user());
        try {
            $entitlements->assert($workspace, 'publish_site', ['project' => $project]);
        } catch (EntitlementDeniedException $e) {
            return back()->withErrors(['slug' => $e->getMessage()]);
        }

        $validated = $request->validate([
            'slug' => ['required', 'string', 'max:150', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/'],
        ]);

        try {
            $publishing->publish($project, $validated['slug']);
        } catch (\InvalidArgumentException $e) {
            return back()->withErrors(['slug' => $e->getMessage()]);
        }

        return redirect()->route('projects.publish', $project->id)->with('success', 'Website published successfully!');
    }

    public function unpublishSite(Request $request, BusinessProject $project, PublishingService $publishing): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        $publishing->unpublish($project);

        return back()->with('success', 'Website unpublished.');
    }

    public function restoreSnapshot(Request $request, BusinessProject $project, PublishingService $publishing): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        if (!$publishing->restorePreviousSnapshot($project)) {
            return back()->withErrors(['publish' => 'No previous published snapshot is available to restore.']);
        }

        return back()->with('success', 'Restored the previous published version.');
    }

    public function checkSlug(Request $request, BusinessProject $project, PublishingService $publishing): JsonResponse
    {
        $this->authorizeOwner($request, $project);

        $raw = (string) $request->query('slug', '');
        $check = $publishing->validateAndNormalizeSlug($raw, $project);

        return response()->json($check);
    }

    public function storePage(Request $request, BusinessProject $project, PublishingService $publishing): RedirectResponse|JsonResponse
    {
        $this->authorizeOwner($request, $project);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120'],
            'sections' => ['nullable', 'array'],
            'show_in_nav' => ['nullable', 'boolean'],
            'is_published' => ['nullable', 'boolean'],
        ]);

        $slug = Str::slug($validated['slug'] ?: $validated['title']) ?: 'page-' . ($project->pages()->count() + 1);
        if ($slug === 'home' || in_array($slug, config('kreviora.reserved_slugs', []), true)) {
            $slug .= '-page';
        }
        if ($project->pages()->where('slug', $slug)->exists()) {
            $slug .= '-' . ($project->pages()->count() + 1);
        }

        $page = $project->pages()->create([
            'title' => trim($validated['title']),
            'slug' => $slug,
            'page_type' => 'custom',
            'sections' => !empty($validated['sections']) ? $validated['sections'] : ['Story', 'Contact'],
            'show_in_nav' => $validated['show_in_nav'] ?? true,
            'is_published' => $validated['is_published'] ?? true,
            'sort_order' => (int) ($project->pages()->max('sort_order') ?? 0) + 1,
            'robots_index' => true,
        ]);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'page' => $publishing->serializePage($page),
            ]);
        }

        return back()->with('success', "Added page \"{$page->title}\".");
    }

    public function updatePage(Request $request, BusinessProject $project, SitePage $page, PublishingService $publishing): RedirectResponse|JsonResponse
    {
        $this->authorizeOwner($request, $project);

        if ($page->business_project_id !== $project->id) {
            abort(403);
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:120'],
            'slug' => ['sometimes', 'string', 'max:120'],
            'sections' => ['sometimes', 'array'],
            'show_in_nav' => ['sometimes', 'boolean'],
            'is_published' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'seo_title' => ['nullable', 'string', 'max:180'],
            'seo_description' => ['nullable', 'string', 'max:500'],
            'og_image_url' => ['nullable', 'string', 'max:500'],
            'robots_index' => ['sometimes', 'boolean'],
        ]);

        if ($page->slug === 'home') {
            $validated['slug'] = 'home';
            $validated['is_published'] = true;
        } elseif (array_key_exists('slug', $validated)) {
            $nextSlug = Str::slug($validated['slug']);
            if ($nextSlug === '' || $nextSlug === 'home' || in_array($nextSlug, config('kreviora.reserved_slugs', []), true)) {
                return back()->withErrors(['page_slug' => 'Choose a valid non-reserved page URL slug.']);
            }
            $exists = $project->pages()->where('slug', $nextSlug)->where('id', '!=', $page->id)->exists();
            if ($exists) {
                return back()->withErrors(['page_slug' => 'Another page in this website already uses that slug.']);
            }
            $validated['slug'] = $nextSlug;
        }

        $page->update($validated);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'page' => $publishing->serializePage($page->fresh()),
            ]);
        }

        return back()->with('success', "Updated settings for \"{$page->title}\".");
    }

    public function destroyPage(Request $request, BusinessProject $project, SitePage $page): RedirectResponse|JsonResponse
    {
        $this->authorizeOwner($request, $project);

        if ($page->business_project_id !== $project->id) {
            abort(403);
        }

        if ($page->slug === 'home') {
            return back()->withErrors(['page' => 'The Home page cannot be deleted.']);
        }

        $page->delete();

        if ($request->wantsJson()) {
            return response()->json(['success' => true]);
        }

        return back()->with('success', 'Page deleted.');
    }

    public function storeDomain(
        Request $request,
        BusinessProject $project,
        DomainManagementService $domains,
        WorkspaceService $workspaces,
        EntitlementService $entitlements
    ): RedirectResponse {
        $this->authorizeOwner($request, $project, 'publish');

        $workspace = $project->workspace ?? $workspaces->resolveCurrentWorkspace($request->user());
        try {
            $entitlements->assert($workspace, 'add_custom_domain', ['project' => $project]);
        } catch (EntitlementDeniedException $e) {
            return back()->withErrors(['domain' => $e->getMessage()]);
        }

        $validated = $request->validate([
            'domain' => ['required', 'string', 'max:253'],
        ]);

        try {
            $domains->addDomain($project, $validated['domain']);
        } catch (\InvalidArgumentException $e) {
            return back()->withErrors(['domain' => $e->getMessage()]);
        }

        return back()->with('success', 'Custom domain added. Configure the TXT record below and click Verify DNS.');
    }

    public function verifyDomain(Request $request, BusinessProject $project, CustomDomain $domain, DomainManagementService $domains): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        if ($domain->business_project_id !== $project->id) {
            abort(403);
        }

        $updated = $domains->verifyDomain($domain);
        if ($updated->status === 'verified') {
            return back()->with('success', "Ownership verified for {$updated->domain}.");
        }

        return back()->withErrors(['domain_verify' => $updated->last_error ?: 'DNS verification failed.']);
    }

    public function setPrimaryDomain(Request $request, BusinessProject $project, CustomDomain $domain, DomainManagementService $domains): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        if ($domain->business_project_id !== $project->id) {
            abort(403);
        }

        try {
            $domains->setPrimaryDomain($project, $domain);
        } catch (\InvalidArgumentException $e) {
            return back()->withErrors(['domain' => $e->getMessage()]);
        }

        return back()->with('success', "{$domain->domain} set as primary domain.");
    }

    public function destroyDomain(Request $request, BusinessProject $project, CustomDomain $domain): RedirectResponse
    {
        $this->authorizeOwner($request, $project);

        if ($domain->business_project_id !== $project->id) {
            abort(403);
        }

        $wasPrimary = $domain->is_primary;
        $domain->delete();

        if ($wasPrimary) {
            $next = $project->customDomains()->where('status', 'verified')->first() ?? $project->customDomains()->first();
            if ($next) {
                $next->update(['is_primary' => true]);
            }
        }

        return back()->with('success', 'Custom domain removed.');
    }

    public function duplicate(
        Request $request,
        BusinessProject $project,
        WorkspaceService $workspaces,
        EntitlementService $entitlements
    ): RedirectResponse {
        $this->authorizeOwner($request, $project, 'edit');

        $workspace = $project->workspace ?? $workspaces->resolveCurrentWorkspace($request->user());
        try {
            $entitlements->assert($workspace, 'create_project');
        } catch (EntitlementDeniedException $e) {
            return back()->withErrors(['plan' => $e->getMessage()]);
        }

        $clone = $project->replicate();
        $clone->user_id = $request->user()->id;
        $clone->workspace_id = $workspace->id;
        $clone->name = $project->name . ' (Copy)';
        $clone->status = 'draft';
        $clone->slug = Str::slug($clone->name) . '-' . Str::random(4);
        $clone->is_published = false;
        $clone->save();

        return redirect()->route('dashboard')->with('success', 'Project duplicated.');
    }

    public function destroy(Request $request, BusinessProject $project): RedirectResponse
    {
        $this->authorizeOwner($request, $project, 'delete');

        $project->delete();

        return redirect()->route('dashboard')->with('success', 'Project deleted.');
    }

    protected function authorizeOwner(Request $request, BusinessProject $project, string $ability = 'edit'): void
    {
        if (!app(WorkspaceService::class)->canAccessProject($request->user(), $project, $ability)) {
            abort(403, 'Unauthorized access to project.');
        }
    }
}
