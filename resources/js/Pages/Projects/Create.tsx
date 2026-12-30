import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import OnboardingStepper from '@/Components/Projects/OnboardingStepper';
import BusinessIdentityCard from '@/Components/Projects/BusinessIdentityCard';
import SourceUploader from '@/Components/Projects/SourceUploader';
import BusinessLinksSection from '@/Components/Projects/BusinessLinksSection';
import GuidedDetailsSection from '@/Components/Projects/GuidedDetailsSection';
import ThemePicker from '@/Components/Projects/ThemePicker';
import ReadinessRail from '@/Components/Projects/ReadinessRail';
import {
    CreateProps,
    DEFAULT_UPLOAD_LIMITS,
    OnboardingMode,
    ProcessingWarning,
    ProductItem,
    SavedEvidence,
} from '@/Components/Projects/types';
import { normalizeThemeId, PrimaryWebsiteThemeId } from '@/types/theme';

export default function Create({
    project,
    existingFiles = [],
    uploadLimits = DEFAULT_UPLOAD_LIMITS,
    projectAllowance,
    isEditing = false,
}: CreateProps) {
    const existingProfile = project?.profile_data || {};
    const initialTheme = normalizeThemeId(
        existingProfile.brand?.preferred_theme || project?.theme_settings?.theme || 'elegant-premium'
    ) as PrimaryWebsiteThemeId;

    const [mode, setMode] = useState<OnboardingMode>(project?.onboarding_mode || 'hybrid');
    const [currentProjectId, setCurrentProjectId] = useState<number | null>(project?.id || null);
    const [savedFiles, setSavedFiles] = useState<SavedEvidence[]>(existingFiles);
    const [deletingEvidenceId, setDeletingEvidenceId] = useState<number | null>(null);
    const [savingDraft, setSavingDraft] = useState(false);
    const [draftFeedback, setDraftFeedback] = useState<{
        status: 'idle' | 'saving' | 'saved' | 'error';
        message?: string;
    }>({ status: 'idle' });
    const [draftWarnings, setDraftWarnings] = useState<ProcessingWarning[]>([]);
    const isDirtyRef = useRef(false);

    const { data, setData, post, processing, progress, errors } = useForm({
        onboarding_mode: (project?.onboarding_mode || 'hybrid') as OnboardingMode,
        name: project?.name || existingProfile.identity?.name || '',
        city: project?.city || existingProfile.location?.city || '',
        category: project?.category || existingProfile.identity?.category || '',
        description: project?.description || existingProfile.identity?.description || '',
        founded_year: existingProfile.identity?.founded_year || '',
        address: project?.address || existingProfile.location?.address || '',
        state: existingProfile.location?.state || '',
        pincode: existingProfile.location?.pincode || '',
        service_areas: existingProfile.location?.service_areas || '',
        phone: project?.phone || existingProfile.contact?.phone || '',
        whatsapp: existingProfile.contact?.whatsapp || '',
        email: existingProfile.contact?.email || '',
        links: project?.links && project.links.length > 0 ? project.links : [''],
        products_services: (existingProfile.products_services && existingProfile.products_services.length > 0
            ? existingProfile.products_services
            : [{ name: '', desc: '', price: '', category: '', is_specialty: false }]) as ProductItem[],
        hours: existingProfile.operations?.hours || '',
        delivery_available: Boolean(existingProfile.operations?.delivery_available),
        booking_available: Boolean(existingProfile.operations?.booking_available),
        payment_methods: (existingProfile.operations?.payment_methods || []) as string[],
        facilities: (existingProfile.operations?.facilities || []) as string[],
        preferred_colors: existingProfile.brand?.preferred_colors || '',
        preferred_theme: initialTheme,
        objectives: (existingProfile.objectives || []) as string[],
        files: [] as File[],
        profile_data: {} as Record<string, any>,
    });

    // Warn on accidental browser refresh/close or Inertia navigation while unsaved edits exist
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isDirtyRef.current && !processing) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        const removeInertiaBefore = router.on('before', (event) => {
            if (isDirtyRef.current && !processing) {
                const method = event.detail.visit.method;
                if (method === 'get') {
                    return window.confirm('You have unsaved project changes. Leave this page without saving?');
                }
            }
            return true;
        });
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            removeInertiaBefore();
        };
    }, [processing]);

    const updateField = <K extends keyof typeof data>(field: K, value: (typeof data)[K]) => {
        isDirtyRef.current = true;
        setData(field, value);
    };

    const handleModeChange = (nextMode: OnboardingMode) => {
        setMode(nextMode);
        updateField('onboarding_mode', nextMode);
    };

    const compileProfileData = () => ({
        identity: {
            name: data.name,
            category: data.category,
            description: data.description,
            founded_year: data.founded_year,
        },
        location: {
            address: data.address,
            city: data.city,
            state: data.state,
            pincode: data.pincode,
            service_areas: data.service_areas,
        },
        contact: {
            phone: data.phone,
            whatsapp: data.whatsapp,
            email: data.email,
        },
        products_services: data.products_services.filter((p) => p.name.trim().length > 0),
        operations: {
            hours: data.hours,
            delivery_available: data.delivery_available,
            booking_available: data.booking_available,
            payment_methods: data.payment_methods,
            facilities: data.facilities,
        },
        brand: {
            preferred_colors: data.preferred_colors,
            preferred_theme: data.preferred_theme,
        },
        objectives: data.objectives,
    });

    const handleSaveDraft = async () => {
        setSavingDraft(true);
        setDraftWarnings([]);
        setDraftFeedback({ status: 'saving', message: 'Saving draft…' });

        try {
            const formData = new FormData();
            if (currentProjectId) {
                formData.append('project_id', currentProjectId.toString());
            }
            formData.append('onboarding_mode', mode);
            formData.append('preferred_theme', data.preferred_theme);
            formData.append('name', data.name);
            formData.append('city', data.city);
            formData.append('category', data.category);
            formData.append('address', data.address);
            formData.append('phone', data.phone);
            formData.append('description', data.description);
            formData.append('profile_data', JSON.stringify(compileProfileData()));

            data.links.forEach((link, idx) => {
                if (link && link.trim()) {
                    formData.append(`links[${idx}]`, link.trim());
                }
            });

            data.files.forEach((file) => {
                formData.append('files[]', file);
            });

            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

            const res = await fetch(route('projects.save-draft'), {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrfToken,
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: formData,
            });

            const json = await res.json();
            if (res.ok && json.success) {
                if (json.project_id) {
                    setCurrentProjectId(json.project_id);
                }
                if (Array.isArray(json.existingFiles)) {
                    setSavedFiles(json.existingFiles);
                }
                if (Array.isArray(json.warnings)) {
                    setDraftWarnings(json.warnings);
                }
                if (data.files.length > 0) {
                    setData('files', []);
                }
                isDirtyRef.current = false;
                setDraftFeedback({
                    status: 'saved',
                    message: `Draft saved at ${json.saved_at || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
                });
            } else {
                const firstError = json.errors
                    ? (Object.values(json.errors).flat()[0] as string | undefined)
                    : undefined;
                setDraftFeedback({
                    status: 'error',
                    message: firstError || json.message || 'Could not save draft. Please review your fields.',
                });
            }
        } catch {
            setDraftFeedback({
                status: 'error',
                message: 'Network issue while saving draft. Your inputs are still here — please try again.',
            });
        } finally {
            setSavingDraft(false);
        }
    };

    const handleDeleteSavedEvidence = async (evidence: SavedEvidence) => {
        const targetProjectId = currentProjectId || project?.id;
        if (!targetProjectId) return;

        setDeletingEvidenceId(evidence.id);
        setDraftWarnings([]);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch(
                route('projects.evidences.destroy', { project: targetProjectId, evidence: evidence.id }),
                {
                    method: 'DELETE',
                    headers: {
                        'X-CSRF-TOKEN': csrfToken,
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                }
            );

            const json = await res.json();
            if (res.ok && json.success) {
                if (Array.isArray(json.existingFiles)) {
                    setSavedFiles(json.existingFiles);
                } else {
                    setSavedFiles((prev) => prev.filter((item) => item.id !== evidence.id));
                }
                setDraftFeedback({
                    status: 'saved',
                    message: `Removed "${evidence.name}".`,
                });
            } else {
                setDraftFeedback({
                    status: 'error',
                    message: json.message || `Could not remove "${evidence.name}".`,
                });
            }
        } catch {
            setDraftFeedback({
                status: 'error',
                message: `Network error while removing "${evidence.name}".`,
            });
        } finally {
            setDeletingEvidenceId(null);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        isDirtyRef.current = false;

        const targetId = currentProjectId || project?.id;
        (data as any).profile_data = compileProfileData();

        const options = {
            forceFormData: true,
            onError: () => {
                isDirtyRef.current = true;
            },
        };

        if ((isEditing && project) || targetId) {
            post(route('projects.update', targetId), {
                ...options,
                headers: { 'X-HTTP-Method-Override': 'PUT' },
            });
        } else {
            post(route('projects.store'), options);
        }
    };

    const pageTitle = isEditing ? 'Edit project intake' : 'New website project';
    const validLinksCount = data.links.filter((l) => l.trim().length > 0).length;
    const hasGuidedDetails = Boolean(
        data.phone.trim() ||
            data.email.trim() ||
            data.address.trim() ||
            data.hours.trim() ||
            data.products_services.some((p) => p.name.trim())
    );
    const errorEntries = Object.entries(errors as Record<string, string>);
    const serverFileError = errorEntries.find(([k]) => k === 'files' || k.startsWith('files.'))?.[1];

    return (
        <AppLayout title={pageTitle} breadcrumb="Business sources">
            <Head title={`${pageTitle} — KREVIORA`} />

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Compact back link */}
                <div className="flex items-center justify-between gap-3">
                    <Link
                        href={route('dashboard')}
                        className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-app-secondary hover:text-app-primary transition-colors"
                    >
                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">arrow_back</span>
                        Back to dashboard
                    </Link>
                    {currentProjectId && (
                        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-app-elevated border border-app-border text-app-secondary">
                            Draft #{currentProjectId}
                        </span>
                    )}
                </div>

                {/* Stage Header + Mode Switcher */}
                <OnboardingStepper
                    mode={mode}
                    onModeChange={handleModeChange}
                    isEditing={isEditing}
                />

                {/* Project limit notice (Screen 07 entitlement feedback) */}
                {!isEditing && !currentProjectId && projectAllowance && !projectAllowance.allowed && (
                    <div
                        role="alert"
                        className="rounded-xl border border-app-warning/35 bg-app-warning-bg px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-app-warning"
                    >
                        <div className="flex items-start gap-2.5">
                            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">warning</span>
                            <p className="font-body text-[13px] font-medium">
                                {projectAllowance.reason || 'Your workspace has reached its project limit.'}
                            </p>
                        </div>
                        <Link
                            href={route('billing.index')}
                            className="font-label text-[12.5px] font-semibold underline underline-offset-2 shrink-0"
                        >
                            Manage plan &amp; workspaces
                        </Link>
                    </div>
                )}

                {/* Top Server Validation Summary */}
                {errorEntries.length > 0 && (
                    <div
                        role="alert"
                        className="rounded-xl border border-error/30 bg-error-container/70 px-4 py-3.5 space-y-1.5"
                    >
                        <div className="flex items-center gap-2 font-label text-[13px] font-semibold text-on-error-container">
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">error</span>
                            Please check the following before continuing
                        </div>
                        <ul className="list-disc list-inside space-y-0.5 font-body text-[12.5px] text-on-error-container">
                            {errorEntries.map(([key, msg]) => (
                                <li key={key}>{msg}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Two-Column Workspace: Main Column + Sticky Readiness Rail */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-8 flex flex-col gap-5 min-w-0">
                        <BusinessIdentityCard
                            name={data.name}
                            city={data.city}
                            category={data.category}
                            description={data.description}
                            errors={{
                                name: errors.name,
                                city: errors.city,
                                category: errors.category,
                                description: errors.description,
                            }}
                            onChange={(field, value) => updateField(field, value)}
                        />

                        {/* Upload Sources (primary in Hybrid & Upload-first; still accessible in Guided-first below) */}
                        {mode !== 'guided_first' && (
                            <SourceUploader
                                queuedFiles={data.files}
                                savedFiles={savedFiles}
                                limits={uploadLimits}
                                uploadProgress={progress?.percentage ?? null}
                                deletingEvidenceId={deletingEvidenceId}
                                serverFileError={serverFileError}
                                onAddFiles={(added) => updateField('files', [...data.files, ...added])}
                                onRemoveQueued={(idx) =>
                                    updateField(
                                        'files',
                                        data.files.filter((_, i) => i !== idx)
                                    )
                                }
                                onDeleteSaved={handleDeleteSavedEvidence}
                            />
                        )}

                        {mode !== 'guided_first' && (
                            <BusinessLinksSection
                                links={data.links}
                                errors={errors as Record<string, string>}
                                onChange={(idx, value) => {
                                    const next = [...data.links];
                                    next[idx] = value;
                                    updateField('links', next);
                                }}
                                onAdd={() => updateField('links', [...data.links, ''])}
                                onRemove={(idx) =>
                                    updateField(
                                        'links',
                                        data.links.filter((_, i) => i !== idx)
                                    )
                                }
                            />
                        )}

                        {/* Guided Business Details (Expanded cleanly in Guided-first & Hybrid; hidden by default only in Upload-first) */}
                        {mode !== 'upload_first' && (
                            <GuidedDetailsSection
                                mode={mode}
                                values={{
                                    founded_year: data.founded_year,
                                    address: data.address,
                                    state: data.state,
                                    pincode: data.pincode,
                                    service_areas: data.service_areas,
                                    phone: data.phone,
                                    whatsapp: data.whatsapp,
                                    email: data.email,
                                    products_services: data.products_services,
                                    hours: data.hours,
                                    delivery_available: data.delivery_available,
                                    booking_available: data.booking_available,
                                    payment_methods: data.payment_methods,
                                    facilities: data.facilities,
                                    preferred_colors: data.preferred_colors,
                                    preferred_theme: data.preferred_theme,
                                    objectives: data.objectives,
                                }}
                                onFieldChange={(field, value) => updateField(field as any, value as any)}
                            />
                        )}

                        {/* In Upload-first, keep website theme selection accessible in a dedicated compact card */}
                        {mode === 'upload_first' && (
                            <section className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="space-y-0.5">
                                        <h3 className="font-title text-[16px] font-semibold text-app-primary">
                                            Website theme direction
                                        </h3>
                                        <p className="font-body text-[12.5px] text-app-secondary">
                                            Choose one of KREVIORA&apos;s 7 canonical website themes for your generated site.
                                        </p>
                                    </div>
                                    <span className="rounded-full bg-teal-tint border border-teal/30 px-2 py-0.5 font-mono text-[10px] text-teal-ink shrink-0">
                                        Persisted
                                    </span>
                                </div>
                                <ThemePicker
                                    selectedTheme={data.preferred_theme}
                                    preferredColors={data.preferred_colors}
                                    onSelectTheme={(id) => updateField('preferred_theme', id)}
                                    onChangeColors={(val) => updateField('preferred_colors', val)}
                                />
                            </section>
                        )}

                        {/* In Guided-first, still allow optional supporting uploads without blocking */}
                        {mode === 'guided_first' && (
                            <SourceUploader
                                queuedFiles={data.files}
                                savedFiles={savedFiles}
                                limits={uploadLimits}
                                uploadProgress={progress?.percentage ?? null}
                                deletingEvidenceId={deletingEvidenceId}
                                serverFileError={serverFileError}
                                onAddFiles={(added) => updateField('files', [...data.files, ...added])}
                                onRemoveQueued={(idx) =>
                                    updateField(
                                        'files',
                                        data.files.filter((_, i) => i !== idx)
                                    )
                                }
                                onDeleteSaved={handleDeleteSavedEvidence}
                            />
                        )}
                    </div>

                    {/* Right Sticky Readiness Rail */}
                    <div className="lg:col-span-4 min-w-0">
                        <ReadinessRail
                            hasName={data.name.trim().length > 0}
                            hasCity={data.city.trim().length > 0}
                            queuedCount={data.files.length}
                            savedCount={savedFiles.length}
                            linksCount={validLinksCount}
                            hasGuidedDetails={hasGuidedDetails}
                            selectedTheme={data.preferred_theme}
                            processing={processing}
                            savingDraft={savingDraft}
                            draftFeedback={draftFeedback}
                            draftWarnings={draftWarnings}
                            onSaveDraft={handleSaveDraft}
                        />
                    </div>
                </div>
            </form>
        </AppLayout>
    );
}
