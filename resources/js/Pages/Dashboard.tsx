import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Badge from '@/Components/Badge';
import ThemeTemplatesSection from '@/Components/Dashboard/ThemeTemplatesSection';
import { getThemeTokens } from '@/types/theme';

interface Project {
    id: number;
    name: string;
    city: string;
    category: string;
    status: string;
    kind: string;
    slug?: string | null;
    is_published?: boolean;
    public_url?: string | null;
    theme_id?: string | null;
    evidences_count?: number;
    facts_count?: number;
    confirmed_facts_count?: number;
    conflict_facts_count?: number;
    updated: string;
    updated_at_iso?: string | null;
}

interface ActivityItem {
    id: string;
    type: 'published' | 'project' | 'source' | 'conflict';
    title: string;
    description: string;
    time: string;
}

interface DashboardProps {
    projects: Project[];
    metrics: {
        total: number;
        published: number;
        needsReview: number;
        draft?: number;
        totalSources?: number;
        totalFacts?: number;
        confirmedFacts?: number;
        totalConflicts?: number;
        storageBytes?: number;
    };
    activity?: ActivityItem[];
}

function formatBytes(bytes: number): string {
    if (!bytes || bytes <= 0) return '0 KB';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function ProjectPreviewFrame({
    project,
    compact = false,
}: {
    project: Project;
    compact?: boolean;
}) {
    const tokens = getThemeTokens(project.theme_id || 'elegant-premium');
    const urlLabel =
        project.slug && project.is_published
            ? `/sites/${project.slug}`
            : (project.category || 'Local business').toLowerCase();

    if (compact) {
        return (
            <div
                aria-hidden="true"
                className="w-[72px] h-[50px] sm:w-[96px] sm:h-[64px] rounded-md border border-app-border overflow-hidden shrink-0 flex flex-col justify-between p-1.5 sm:p-2"
                style={{ backgroundColor: tokens.bgCanvas }}
            >
                <div className="flex items-center justify-between gap-1">
                    <span className="h-1 w-5 rounded-full" style={{ backgroundColor: tokens.textPrimary, opacity: 0.7 }} />
                    <span className="h-1.5 w-3 rounded-full" style={{ backgroundColor: tokens.accentPrimary }} />
                </div>
                <div className="space-y-1">
                    <div className="h-1.5 w-4/5 rounded-sm" style={{ backgroundColor: tokens.textPrimary, opacity: 0.85 }} />
                    <div className="flex items-center gap-1">
                        <span className="h-1 w-3/5 rounded-sm" style={{ backgroundColor: tokens.textMuted, opacity: 0.55 }} />
                        <span
                            className="h-2.5 flex-1 rounded-sm"
                            style={{ backgroundColor: tokens.accentSoft, border: `1px solid ${tokens.borderAccent}` }}
                        />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            aria-hidden="true"
            className="relative aspect-[16/10] w-full overflow-hidden border-b border-app-border flex flex-col"
            style={{ backgroundColor: tokens.bgCanvas }}
        >
            {/* Mini browser bar */}
            <div
                className="flex items-center justify-between gap-2 px-3 py-1.5 border-b shrink-0"
                style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
            >
                <div className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                </div>
                <span
                    className="font-mono text-[9.5px] px-2 py-0.5 rounded truncate max-w-[68%]"
                    style={{ backgroundColor: tokens.bgAlt, color: tokens.textMuted }}
                >
                    {urlLabel}
                </span>
                <span className="h-1.5 w-4 rounded-full" style={{ backgroundColor: tokens.accentPrimary }} />
            </div>

            {/* Live theme-styled mini hero canvas */}
            <div className="flex-1 p-3.5 sm:p-4 flex flex-col justify-between transition-transform duration-300 ease-out group-hover:scale-[1.02]">
                <div className="flex items-center justify-between gap-2">
                    <span
                        className="inline-block text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded"
                        style={{
                            backgroundColor: tokens.accentSoft,
                            color: tokens.textPrimary,
                            border: `1px solid ${tokens.borderAccent}`,
                        }}
                    >
                        {project.category || 'Business'}
                    </span>
                    <span
                        className="text-[9.5px] font-medium truncate max-w-[40%]"
                        style={{ color: tokens.textMuted }}
                    >
                        {project.city}
                    </span>
                </div>

                <div className="grid grid-cols-12 gap-3 items-end">
                    <div className="col-span-7 space-y-1.5 min-w-0">
                        <p
                            className="text-[15px] leading-[18px] font-bold line-clamp-2"
                            style={{ fontFamily: tokens.fontHeading, color: tokens.textPrimary }}
                        >
                            {project.name}
                        </p>
                        <div className="flex items-center gap-1.5 pt-0.5">
                            <span
                                className="inline-block h-2.5 w-12 rounded-sm"
                                style={{ backgroundColor: tokens.accentPrimary }}
                            />
                            <span
                                className="inline-block h-2.5 w-8 rounded-sm border"
                                style={{ borderColor: tokens.borderAccent, backgroundColor: tokens.bgSurface }}
                            />
                        </div>
                    </div>

                    <div
                        className="col-span-5 rounded-md border p-2 space-y-1.5"
                        style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                    >
                        <div className="h-1.5 w-full rounded-full" style={{ backgroundColor: tokens.textPrimary, opacity: 0.7 }} />
                        <div className="h-1.5 w-3/4 rounded-full" style={{ backgroundColor: tokens.textMuted, opacity: 0.45 }} />
                        <div className="h-5 w-full rounded-sm" style={{ backgroundColor: tokens.accentSoft, border: `1px solid ${tokens.borderAccent}` }} />
                    </div>
                </div>
            </div>
        </div>
    );
}

const FILTER_TABS = [
    { key: 'all', label: 'All' },
    { key: 'published', label: 'Published' },
    { key: 'ready_to_edit', label: 'Ready to edit' },
    { key: 'needs_review', label: 'Needs review' },
    { key: 'draft', label: 'Draft' },
] as const;

type FilterKey = (typeof FILTER_TABS)[number]['key'];

const ONBOARDING_STEPS = [
    {
        num: '01',
        title: 'Upload business sources',
        desc: 'PDF brochures, menus, spreadsheets, images, or a public website URL.',
        icon: 'upload_file',
    },
    {
        num: '02',
        title: 'Verify extracted facts',
        desc: 'Review key business details and resolve any conflicting sources side by side.',
        icon: 'fact_check',
    },
    {
        num: '03',
        title: 'Customize & publish',
        desc: 'Choose a visual theme, edit sections, and publish your live page.',
        icon: 'rocket_launch',
    },
];

export default function Dashboard({
    projects = [],
    metrics,
    activity = [],
}: DashboardProps) {
    const { auth } = usePage().props as { auth?: { user?: { name?: string } } };
    const fullName = auth?.user?.name || 'there';
    const firstName = fullName.trim().split(/\s+/)[0] || 'there';

    const [filter, setFilter] = useState<FilterKey>('all');
    const [query, setQuery] = useState('');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [activeMenu, setActiveMenu] = useState<number | null>(null);
    const [busyId, setBusyId] = useState<number | null>(null);
    const menuContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (activeMenu === null) return;
        const onPointerDown = (event: MouseEvent) => {
            if (menuContainerRef.current && !menuContainerRef.current.contains(event.target as Node)) {
                setActiveMenu(null);
            }
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setActiveMenu(null);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [activeMenu]);

    const total = metrics.total ?? projects.length;
    const published = metrics.published ?? projects.filter((p) => p.status === 'published').length;
    const needsReview = metrics.needsReview ?? projects.filter((p) => p.status === 'needs_review').length;
    const draftTotal = metrics.draft ?? Math.max(0, total - published);
    const totalSources = metrics.totalSources ?? projects.reduce((sum, p) => sum + (p.evidences_count ?? 0), 0);
    const totalFacts = metrics.totalFacts ?? projects.reduce((sum, p) => sum + (p.facts_count ?? 0), 0);
    const confirmedFacts = metrics.confirmedFacts ?? projects.reduce((sum, p) => sum + (p.confirmed_facts_count ?? 0), 0);
    const totalConflicts = metrics.totalConflicts ?? projects.reduce((sum, p) => sum + (p.conflict_facts_count ?? 0), 0);
    const storageBytes = metrics.storageBytes ?? 0;

    const publishedPct = total > 0 ? Math.round((published / total) * 100) : 0;
    const confirmedPct = totalFacts > 0 ? Math.round((confirmedFacts / totalFacts) * 100) : 0;

    const getTabCount = (key: FilterKey) => {
        if (key === 'all') return projects.length;
        return projects.filter((p) => p.status.toLowerCase() === key).length;
    };

    const filtered = projects.filter((p) => {
        const matchesFilter = filter === 'all' || p.status.toLowerCase() === filter;
        const normalizedQuery = query.trim().toLowerCase();
        const matchesQuery =
            normalizedQuery === '' ||
            p.name.toLowerCase().includes(normalizedQuery) ||
            (p.city || '').toLowerCase().includes(normalizedQuery) ||
            (p.category || '').toLowerCase().includes(normalizedQuery) ||
            (p.slug || '').toLowerCase().includes(normalizedQuery);
        return matchesFilter && matchesQuery;
    });

    const duplicateProject = (id: number) => {
        setActiveMenu(null);
        setBusyId(id);
        router.post(route('projects.duplicate', id), {}, {
            onFinish: () => setBusyId(null),
        });
    };

    const deleteProject = (id: number, name: string) => {
        setActiveMenu(null);
        if (confirm(`Delete "${name}" and its project files? This cannot be undone.`)) {
            setBusyId(id);
            router.delete(route('projects.destroy', id), {
                onFinish: () => setBusyId(null),
            });
        }
    };

    const getPrimaryAction = (project: Project) => {
        if (project.status === 'published' || project.status === 'ready_to_edit') {
            return {
                label: 'Edit',
                icon: 'edit',
                href: route('projects.editor', project.id),
            };
        }
        return {
            label: 'Review facts',
            icon: 'fact_check',
            href: route('projects.review', project.id),
        };
    };

    const getSecondaryAction = (project: Project) => {
        if (project.public_url) {
            return {
                label: 'Preview',
                href: project.public_url,
                external: true,
            };
        }
        if (project.status === 'ready_to_edit') {
            return {
                label: 'Review',
                href: route('projects.review', project.id),
                external: false,
            };
        }
        return {
            label: 'Intake',
            href: route('projects.edit', project.id),
            external: false,
        };
    };

    const renderActivityIcon = (type: ActivityItem['type']) => {
        if (type === 'published') {
            return { icon: 'publish', classes: 'bg-app-success-bg text-app-success' };
        }
        if (type === 'conflict') {
            return { icon: 'warning', classes: 'bg-app-warning-bg text-app-warning' };
        }
        if (type === 'source') {
            return { icon: 'upload_file', classes: 'bg-teal-tint text-teal-ink' };
        }
        return { icon: 'fact_check', classes: 'bg-app-elevated text-app-primary' };
    };

    const renderManageMenu = (project: Project) => (
        <div className="relative">
            <button
                type="button"
                aria-label={`Manage ${project.name}`}
                aria-expanded={activeMenu === project.id}
                disabled={busyId === project.id}
                onClick={() => setActiveMenu(activeMenu === project.id ? null : project.id)}
                className="w-8 h-8 rounded-md border border-transparent hover:border-app-border hover:bg-app-elevated flex items-center justify-center text-app-secondary hover:text-app-primary transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
            >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">more_vert</span>
            </button>

            {activeMenu === project.id && (
                <div
                    role="menu"
                    className="absolute right-0 top-9 z-30 w-48 rounded-lg border border-app-border bg-app-surface p-1.5 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.2)]"
                >
                    {project.public_url && (
                        <a
                            role="menuitem"
                            href={project.public_url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => setActiveMenu(null)}
                            className="flex items-center gap-2 px-3 py-2 rounded-md font-label text-[12.5px] text-app-primary hover:bg-app-elevated"
                        >
                            <span className="material-symbols-outlined text-[16px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">open_in_new</span>
                            View live website
                        </a>
                    )}
                    <Link
                        role="menuitem"
                        href={route('projects.publish', project.id)}
                        onClick={() => setActiveMenu(null)}
                        className="flex items-center gap-2 px-3 py-2 rounded-md font-label text-[12.5px] text-app-primary hover:bg-app-elevated"
                    >
                        <span className="material-symbols-outlined text-[16px] text-app-secondary" aria-hidden="true">public</span>
                        Publish settings
                    </Link>
                    <Link
                        role="menuitem"
                        href={route('projects.review', project.id)}
                        onClick={() => setActiveMenu(null)}
                        className="flex items-center gap-2 px-3 py-2 rounded-md font-label text-[12.5px] text-app-primary hover:bg-app-elevated"
                    >
                        <span className="material-symbols-outlined text-[16px] text-app-secondary" aria-hidden="true">fact_check</span>
                        Review facts
                    </Link>
                    <Link
                        role="menuitem"
                        href={route('projects.edit', project.id)}
                        onClick={() => setActiveMenu(null)}
                        className="flex items-center gap-2 px-3 py-2 rounded-md font-label text-[12.5px] text-app-primary hover:bg-app-elevated"
                    >
                        <span className="material-symbols-outlined text-[16px] text-app-secondary" aria-hidden="true">edit_note</span>
                        Edit intake details
                    </Link>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => duplicateProject(project.id)}
                        className="flex w-full items-center gap-2 px-3 py-2 rounded-md font-label text-[12.5px] text-app-primary hover:bg-app-elevated"
                    >
                        <span className="material-symbols-outlined text-[16px] text-app-secondary" aria-hidden="true">content_copy</span>
                        Duplicate project
                    </button>
                    <div className="my-1 border-t border-app-border" />
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => deleteProject(project.id, project.name)}
                        className="flex w-full items-center gap-2 px-3 py-2 rounded-md font-label text-[12.5px] text-error hover:bg-error-container/40"
                    >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                        Delete project
                    </button>
                </div>
            )}
        </div>
    );

    return (
        <AppLayout
            title="Workspace Overview"
            breadcrumb="Dashboard"
            projectCount={total}
            conflictCount={totalConflicts}
        >
            <Head title="Dashboard — KREVIORA" />

            <div className="flex flex-col gap-7 lg:gap-9">
                {/* 1. Welcome Header Banner */}
                <section className="relative overflow-hidden bg-app-surface border border-app-border rounded-xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] kreviora-fade-up">
                    {/* Restrained architectural teal accent hairline */}
                    <span
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-deep-navy via-teal to-mint"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-10 -top-10 w-64 h-64 kreviora-grid-bg opacity-50"
                    />

                    <div className="relative flex flex-col gap-1.5 min-w-0">
                        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal">
                            Welcome back, {firstName}
                        </span>
                        <h2 className="font-headline text-[24px] sm:text-[26px] leading-[32px] tracking-[-0.02em] font-bold text-app-primary">
                            {total > 0 ? 'Your website workspace is ready.' : 'Let’s build your first website.'}
                        </h2>
                        <p className="font-body text-[14px] leading-[22px] text-app-secondary max-w-2xl">
                            {total > 0
                                ? `${published} published ${published === 1 ? 'website' : 'websites'} and ${draftTotal} ${draftTotal === 1 ? 'project' : 'projects'} in progress${needsReview > 0 ? ` — ${needsReview} awaiting fact review` : ''}.`
                                : 'Bring brochures, menus, spreadsheets, or a website URL. Verify your facts first, then shape a distinctive website.'}
                        </p>
                    </div>

                    <div className="relative flex flex-wrap items-center gap-2.5 shrink-0">
                        <a
                            href="#templates"
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-md border border-app-border bg-app-surface text-app-primary font-label text-[13.5px] font-medium hover:bg-app-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                        >
                            <span className="material-symbols-outlined text-[17px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">palette</span>
                            <span>Browse themes</span>
                        </a>
                        <Link
                            href={route('projects.create')}
                            className="lg:hidden inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-md bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[13.5px] font-medium hover:bg-app-accent-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                        >
                            <span className="material-symbols-outlined text-[18px] text-mint [[data-theme=midnight-pro]_&]:text-deep-navy" aria-hidden="true">add</span>
                            <span>Create website</span>
                        </Link>
                    </div>
                </section>

                {/* 2. Active Workspace vs First-Project Onboarding */}
                {total > 0 ? (
                    <>
                        {/* Overview Statistics (Strictly Real DB Values) */}
                        <section
                            aria-label="Workspace overview statistics"
                            className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 kreviora-fade-up kreviora-delay-1"
                        >
                            <article className="bg-app-surface border border-app-border rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all duration-200 hover:border-app-secondary/35 hover:shadow-[0_6px_18px_-10px_rgba(15,23,42,0.12)]">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-label text-[12.5px] font-medium text-app-secondary">Total websites</span>
                                    <span className="w-8 h-8 rounded-lg bg-app-elevated border border-app-border flex items-center justify-center text-app-primary">
                                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">web</span>
                                    </span>
                                </div>
                                <div className="space-y-1">
                                    <p className="font-headline text-[28px] leading-none font-bold text-app-primary tabular-nums">
                                        {total}
                                    </p>
                                    <p className="font-body text-[12px] text-app-secondary">
                                        {totalSources > 0
                                            ? `${totalSources} source ${totalSources === 1 ? 'file' : 'files'} attached`
                                            : 'No source files yet'}
                                    </p>
                                </div>
                            </article>

                            <article className="bg-app-surface border border-app-border rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all duration-200 hover:border-teal/40 hover:shadow-[0_6px_18px_-10px_rgba(15,23,42,0.12)]">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-label text-[12.5px] font-medium text-app-secondary">Published</span>
                                    <span className="w-8 h-8 rounded-lg bg-app-success-bg flex items-center justify-center text-app-success">
                                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">public</span>
                                    </span>
                                </div>
                                <div className="space-y-2">
                                    <div className="flex items-baseline justify-between gap-2">
                                        <p className="font-headline text-[28px] leading-none font-bold text-app-primary tabular-nums">
                                            {published}
                                        </p>
                                        <span className="font-mono text-[11px] text-app-secondary tabular-nums">
                                            {publishedPct}%
                                        </span>
                                    </div>
                                    <div className="w-full h-1.5 rounded-full bg-app-bg overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-teal transition-[width] duration-300"
                                            style={{ width: `${publishedPct}%` }}
                                        />
                                    </div>
                                </div>
                            </article>

                            <article className="bg-app-surface border border-app-border rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all duration-200 hover:border-app-secondary/35 hover:shadow-[0_6px_18px_-10px_rgba(15,23,42,0.12)]">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-label text-[12.5px] font-medium text-app-secondary">Drafts</span>
                                    <span className="w-8 h-8 rounded-lg bg-app-warning-bg flex items-center justify-center text-app-warning">
                                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">edit_document</span>
                                    </span>
                                </div>
                                <div className="space-y-1">
                                    <p className="font-headline text-[28px] leading-none font-bold text-app-primary tabular-nums">
                                        {draftTotal}
                                    </p>
                                    <p className="font-body text-[12px] text-app-secondary">
                                        {needsReview > 0
                                            ? `${needsReview} awaiting fact review`
                                            : draftTotal > 0
                                              ? 'Ready to finish & publish'
                                              : 'All websites are live'}
                                    </p>
                                </div>
                            </article>

                            <article className="bg-app-surface border border-app-border rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all duration-200 hover:border-app-secondary/35 hover:shadow-[0_6px_18px_-10px_rgba(15,23,42,0.12)]">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-label text-[12.5px] font-medium text-app-secondary">Verified facts</span>
                                    <span className="w-8 h-8 rounded-lg bg-teal-tint border border-teal/25 flex items-center justify-center text-teal-ink">
                                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">verified</span>
                                    </span>
                                </div>
                                <div className="space-y-2">
                                    <div className="flex items-baseline justify-between gap-2">
                                        <p className="font-headline text-[28px] leading-none font-bold text-app-primary tabular-nums">
                                            {confirmedFacts}
                                            {totalFacts > 0 && (
                                                <span className="text-[14px] font-medium text-app-muted">/{totalFacts}</span>
                                            )}
                                        </p>
                                        {storageBytes > 0 && (
                                            <span className="font-mono text-[10.5px] text-app-secondary">
                                                {formatBytes(storageBytes)}
                                            </span>
                                        )}
                                    </div>
                                    <div className="w-full h-1.5 rounded-full bg-app-bg overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-mint transition-[width] duration-300"
                                            style={{ width: `${confirmedPct}%` }}
                                        />
                                    </div>
                                </div>
                            </article>
                        </section>

                        {/* Website Project Gallery */}
                        <section id="websites" className="scroll-mt-24 flex flex-col gap-4 kreviora-fade-up kreviora-delay-2">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                    <h3 className="font-headline text-[20px] leading-[28px] tracking-[-0.015em] font-bold text-app-primary">
                                        My websites
                                    </h3>
                                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-app-surface border border-app-border text-app-secondary tabular-nums">
                                        {filtered.length}
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    {/* Live Search */}
                                    <div className="flex-1 sm:flex-none flex items-center gap-2 rounded-md border border-app-border bg-app-surface px-3 min-h-[38px] focus-within:border-teal focus-within:ring-2 focus-within:ring-teal/20 transition-colors">
                                        <span className="material-symbols-outlined text-[18px] text-app-muted" aria-hidden="true">search</span>
                                        <input
                                            type="search"
                                            aria-label="Search websites"
                                            placeholder="Search name, city, category…"
                                            value={query}
                                            onChange={(e) => setQuery(e.target.value)}
                                            className="w-full sm:w-52 border-0 bg-transparent p-0 font-body text-[13px] text-app-primary placeholder:text-app-muted focus:outline-none focus:ring-0"
                                        />
                                    </div>

                                    {/* Grid / List View Switcher */}
                                    <div
                                        className="inline-flex items-center rounded-md border border-app-border bg-app-surface p-0.5"
                                        role="group"
                                        aria-label="Project layout view"
                                    >
                                        <button
                                            type="button"
                                            aria-label="Grid view"
                                            aria-pressed={viewMode === 'grid'}
                                            onClick={() => setViewMode('grid')}
                                            className={`p-1.5 rounded transition-colors ${
                                                viewMode === 'grid'
                                                    ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy'
                                                    : 'text-app-secondary hover:text-app-primary'
                                            }`}
                                        >
                                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">grid_view</span>
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="List view"
                                            aria-pressed={viewMode === 'list'}
                                            onClick={() => setViewMode('list')}
                                            className={`p-1.5 rounded transition-colors ${
                                                viewMode === 'list'
                                                    ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy'
                                                    : 'text-app-secondary hover:text-app-primary'
                                            }`}
                                        >
                                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">view_list</span>
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Status Filter Tabs */}
                            <div
                                className="flex items-center gap-1.5 overflow-x-auto pb-1"
                                role="tablist"
                                aria-label="Filter websites by status"
                            >
                                {FILTER_TABS.map((tab) => {
                                    const active = filter === tab.key;
                                    const count = getTabCount(tab.key);
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            role="tab"
                                            aria-selected={active}
                                            onClick={() => setFilter(tab.key)}
                                            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-label text-[12px] font-medium transition-colors ${
                                                active
                                                    ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy border-app-accent'
                                                    : 'bg-app-surface text-app-secondary border-app-border hover:text-app-primary hover:border-app-secondary/40'
                                            }`}
                                        >
                                            <span>{tab.label}</span>
                                            <span className={`font-mono text-[10.5px] tabular-nums ${active ? 'opacity-80' : 'text-app-muted'}`}>
                                                {count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Project Cards / Rows */}
                            {filtered.length > 0 ? (
                                <div
                                    ref={menuContainerRef}
                                    className={
                                        viewMode === 'grid'
                                            ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'
                                            : 'flex flex-col gap-3'
                                    }
                                >
                                    {filtered.map((project) => {
                                        const primary = getPrimaryAction(project);
                                        const secondary = getSecondaryAction(project);
                                        const conflicts = project.conflict_facts_count ?? 0;
                                        const factsTotal = project.facts_count ?? 0;
                                        const factsDone = project.confirmed_facts_count ?? 0;
                                        const factsPct = factsTotal > 0 ? Math.round((factsDone / factsTotal) * 100) : 0;

                                        if (viewMode === 'list') {
                                            return (
                                                <article
                                                    key={project.id}
                                                    className={`bg-app-surface border border-app-border rounded-xl p-4 flex flex-col gap-3.5 transition-all duration-200 hover:border-teal/45 hover:shadow-[0_6px_20px_-12px_rgba(15,23,42,0.16)] ${
                                                        busyId === project.id ? 'opacity-60 pointer-events-none' : ''
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-3">
                                                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                                            <ProjectPreviewFrame project={project} compact />
                                                            <div className="min-w-0 flex-1 flex flex-col gap-1">
                                                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                                                    <h4 className="font-title text-[15.5px] leading-[22px] font-semibold text-app-primary truncate">
                                                                        {project.name}
                                                                    </h4>
                                                                    <Badge status={project.status} />
                                                                </div>
                                                                <p className="font-mono text-[11.5px] text-app-secondary truncate">
                                                                    {project.slug && project.is_published
                                                                        ? `/sites/${project.slug}`
                                                                        : [project.category, project.city].filter(Boolean).join(' · ')}
                                                                    {' · '}
                                                                    Updated {project.updated}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-2 shrink-0">
                                                            <div className="hidden sm:flex items-center gap-2">
                                                                {secondary.external ? (
                                                                    <a
                                                                        href={secondary.href}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-md border border-app-border bg-app-surface font-label text-[12.5px] font-medium text-app-primary hover:bg-app-elevated transition-colors"
                                                                    >
                                                                        {secondary.label}
                                                                    </a>
                                                                ) : (
                                                                    <Link
                                                                        href={secondary.href}
                                                                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-md border border-app-border bg-app-surface font-label text-[12.5px] font-medium text-app-primary hover:bg-app-elevated transition-colors"
                                                                    >
                                                                        {secondary.label}
                                                                    </Link>
                                                                )}
                                                                <Link
                                                                    href={primary.href}
                                                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[34px] rounded-md bg-app-accent font-label text-[12.5px] font-medium text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy hover:bg-app-accent-hover transition-colors"
                                                                >
                                                                    {primary.label}
                                                                </Link>
                                                            </div>
                                                            {renderManageMenu(project)}
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-app-border sm:hidden">
                                                        {secondary.external ? (
                                                            <a
                                                                href={secondary.href}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="inline-flex items-center justify-center py-2 px-3 min-h-[38px] rounded-md border border-app-border font-label text-[12.5px] font-medium text-app-primary"
                                                            >
                                                                {secondary.label}
                                                            </a>
                                                        ) : (
                                                            <Link
                                                                href={secondary.href}
                                                                className="inline-flex items-center justify-center py-2 px-3 min-h-[38px] rounded-md border border-app-border font-label text-[12.5px] font-medium text-app-primary"
                                                            >
                                                                {secondary.label}
                                                            </Link>
                                                        )}
                                                        <Link
                                                            href={primary.href}
                                                            className="inline-flex items-center justify-center py-2 px-3 min-h-[38px] rounded-md bg-app-accent font-label text-[12.5px] font-medium text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy"
                                                        >
                                                            {primary.label}
                                                        </Link>
                                                    </div>
                                                </article>
                                            );
                                        }

                                        return (
                                            <article
                                                key={project.id}
                                                className={`group bg-app-surface border border-app-border rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:border-teal/50 hover:shadow-[0_12px_30px_-14px_rgba(15,23,42,0.2)] ${
                                                    busyId === project.id ? 'opacity-60 pointer-events-none' : ''
                                                }`}
                                            >
                                                <ProjectPreviewFrame project={project} />

                                                <div className="p-4 flex flex-col gap-3 flex-1">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0 space-y-1">
                                                            <h4 className="font-title text-[16px] leading-[22px] font-semibold text-app-primary truncate">
                                                                {project.name}
                                                            </h4>
                                                            <p className="font-mono text-[11px] text-app-secondary truncate">
                                                                {project.slug && project.is_published
                                                                    ? `/sites/${project.slug}`
                                                                    : [project.category, project.city].filter(Boolean).join(' · ')}
                                                            </p>
                                                        </div>
                                                        {renderManageMenu(project)}
                                                    </div>

                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <Badge status={project.status} />
                                                        <span className="font-body text-[11.5px] text-app-muted">
                                                            Updated {project.updated}
                                                        </span>
                                                    </div>

                                                    {conflicts > 0 ? (
                                                        <p className="font-label text-[12px] font-medium text-app-warning flex items-center gap-1.5 rounded-md bg-app-warning-bg px-2.5 py-1.5">
                                                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">warning</span>
                                                            {conflicts} {conflicts === 1 ? 'fact conflict' : 'fact conflicts'} need review
                                                        </p>
                                                    ) : factsTotal > 0 ? (
                                                        <div className="space-y-1 pt-0.5">
                                                            <div className="flex items-center justify-between font-mono text-[10.5px] text-app-secondary">
                                                                <span>Facts verified</span>
                                                                <span className="tabular-nums">{factsDone}/{factsTotal}</span>
                                                            </div>
                                                            <div className="h-1.5 w-full rounded-full bg-app-bg overflow-hidden">
                                                                <div
                                                                    className="h-full rounded-full bg-mint transition-[width] duration-300"
                                                                    style={{ width: `${factsPct}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    ) : null}

                                                    <div className="mt-auto pt-3 border-t border-app-border grid grid-cols-2 gap-2">
                                                        {secondary.external ? (
                                                            <a
                                                                href={secondary.href}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-app-border bg-app-surface font-label text-[12.5px] font-medium text-app-primary hover:bg-app-elevated transition-colors"
                                                            >
                                                                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_new</span>
                                                                {secondary.label}
                                                            </a>
                                                        ) : (
                                                            <Link
                                                                href={secondary.href}
                                                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-app-border bg-app-surface font-label text-[12.5px] font-medium text-app-primary hover:bg-app-elevated transition-colors"
                                                            >
                                                                {secondary.label}
                                                            </Link>
                                                        )}

                                                        <Link
                                                            href={primary.href}
                                                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md bg-app-accent font-label text-[12.5px] font-medium text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy hover:bg-app-accent-hover transition-colors"
                                                        >
                                                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">{primary.icon}</span>
                                                            {primary.label}
                                                        </Link>
                                                    </div>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="rounded-xl border border-dashed border-app-border bg-app-surface px-6 py-12 text-center space-y-3">
                                    <span className="mx-auto w-11 h-11 rounded-full bg-app-elevated border border-app-border flex items-center justify-center text-app-muted">
                                        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">search_off</span>
                                    </span>
                                    <p className="font-title text-[16px] font-semibold text-app-primary">
                                        No matching websites
                                    </p>
                                    <p className="font-body text-[13px] text-app-secondary">
                                        Try adjusting your search query or choosing a different status filter.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFilter('all');
                                            setQuery('');
                                        }}
                                        className="inline-flex items-center justify-center px-4 py-2 rounded-md border border-app-border font-label text-[13px] font-medium text-app-primary hover:bg-app-elevated"
                                    >
                                        Clear filters
                                    </button>
                                </div>
                            )}
                        </section>

                        {/* Real Activity Feed */}
                        <section aria-labelledby="activity-heading" className="flex flex-col gap-4">
                            <h3 id="activity-heading" className="font-headline text-[19px] leading-[26px] font-bold text-app-primary">
                                Recent activity
                            </h3>
                            <div className="bg-app-surface border border-app-border rounded-xl p-5">
                                {activity.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {activity.map((item) => {
                                            const iconStyle = renderActivityIcon(item.type);
                                            return (
                                                <div
                                                    key={item.id}
                                                    className="flex items-start gap-3 rounded-lg border border-app-border bg-app-elevated/60 p-3.5"
                                                >
                                                    <span className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${iconStyle.classes}`}>
                                                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                                            {iconStyle.icon}
                                                        </span>
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="font-body text-[13px] leading-[18px] text-app-primary">
                                                            <strong className="font-semibold">{item.title}</strong>{' '}
                                                            <span className="text-app-secondary">{item.description}</span>
                                                        </p>
                                                        <p className="font-mono text-[10.5px] text-app-muted mt-1">
                                                            {item.time}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <p className="font-body text-[13px] text-app-secondary text-center py-6">
                                        No workspace activity recorded yet.
                                    </p>
                                )}
                            </div>
                        </section>
                    </>
                ) : (
                    /* First-Project Onboarding Studio (Real 3-Step Workflow) */
                    <section
                        id="websites"
                        className="scroll-mt-24 bg-app-surface border border-app-border rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 kreviora-fade-up kreviora-delay-1"
                    >
                        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-7">
                            <div className="space-y-2.5">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-tint border border-teal/30 px-2.5 py-1 font-mono text-[10.5px] font-medium uppercase tracking-wider text-teal-ink">
                                    <span className="h-1.5 w-1.5 rounded-full bg-teal" aria-hidden="true" />
                                    First project setup
                                </span>
                                <h3 className="font-headline text-[24px] sm:text-[28px] leading-[34px] tracking-[-0.02em] font-bold text-app-primary">
                                    Turn your business materials into a grounded website
                                </h3>
                                <p className="font-body text-[14px] leading-[22px] text-app-secondary max-w-xl">
                                    No blank-canvas guesswork. KREVIORA reads your real business details, lets you verify every fact, and builds a tailored website you control.
                                </p>
                            </div>

                            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {ONBOARDING_STEPS.map((step) => (
                                    <li
                                        key={step.num}
                                        className="rounded-lg border border-app-border bg-app-elevated/70 p-4 flex flex-col gap-2"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="font-mono text-[11px] font-semibold text-teal-ink [[data-theme=midnight-pro]_&]:text-teal">
                                                {step.num}
                                            </span>
                                            <span className="material-symbols-outlined text-[18px] text-app-secondary" aria-hidden="true">
                                                {step.icon}
                                            </span>
                                        </div>
                                        <h4 className="font-title text-[14px] font-semibold text-app-primary">
                                            {step.title}
                                        </h4>
                                        <p className="font-body text-[12px] leading-[17px] text-app-secondary">
                                            {step.desc}
                                        </p>
                                    </li>
                                ))}
                            </ol>

                            <div className="flex flex-wrap items-center gap-3">
                                <Link
                                    href={route('projects.create')}
                                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] rounded-md bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[14px] font-medium hover:bg-app-accent-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/50"
                                >
                                    <span className="material-symbols-outlined text-[18px] text-mint [[data-theme=midnight-pro]_&]:text-deep-navy" aria-hidden="true">add</span>
                                    <span>Create your first website</span>
                                </Link>
                                <a
                                    href="#templates"
                                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-md border border-app-border bg-app-surface text-app-primary font-label text-[13.5px] font-medium hover:bg-app-elevated transition-colors"
                                >
                                    <span>Explore 7 themes</span>
                                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_downward</span>
                                </a>
                            </div>
                        </div>

                        {/* Right: Clean Restrained Workflow Preview (No fake stats or recycled screenshots) */}
                        <div
                            aria-hidden="true"
                            className="lg:col-span-5 relative border-t lg:border-t-0 lg:border-l border-app-border bg-app-elevated p-6 sm:p-8 flex items-center justify-center min-h-[280px] overflow-hidden"
                        >
                            <div className="absolute inset-0 kreviora-grid-bg opacity-70" />

                            <div className="relative w-full max-w-[320px] flex flex-col gap-3">
                                {/* Step 1 pill */}
                                <div className="self-start rounded-lg border border-app-border bg-app-surface px-3.5 py-2.5 shadow-[0_6px_18px_-10px_rgba(15,23,42,0.16)] flex items-center gap-2.5 kreviora-float-a">
                                    <span className="w-8 h-8 rounded-md bg-teal-tint border border-teal/30 flex items-center justify-center text-teal-ink">
                                        <span className="material-symbols-outlined text-[17px]">description</span>
                                    </span>
                                    <div>
                                        <p className="font-label text-[12px] font-semibold text-app-primary leading-tight">Business brochure</p>
                                        <p className="font-mono text-[10px] text-app-muted">PDF · DOCX · URL</p>
                                    </div>
                                </div>

                                {/* Step 2 pill */}
                                <div className="self-end rounded-lg border border-teal/35 bg-app-surface px-3.5 py-2 shadow-[0_6px_18px_-10px_rgba(15,23,42,0.14)] flex items-center gap-2">
                                    <span className="h-2 w-2 rounded-full bg-teal" />
                                    <span className="font-label text-[11.5px] font-medium text-app-primary">Facts verified before build</span>
                                    <span className="material-symbols-outlined text-[15px] text-app-success">check_circle</span>
                                </div>

                                {/* Step 3 mini site frame */}
                                <div className="rounded-xl border border-app-border bg-app-surface shadow-[0_14px_34px_-16px_rgba(15,23,42,0.22)] overflow-hidden">
                                    <div className="flex items-center justify-between px-3 py-2 border-b border-app-border bg-app-elevated">
                                        <div className="flex items-center gap-1">
                                            <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                                            <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                                            <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                                        </div>
                                        <span className="font-mono text-[9.5px] text-app-muted">/sites/your-business</span>
                                        <span className="inline-flex items-center gap-1 rounded-full bg-app-success-bg px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-app-success">
                                            Ready
                                        </span>
                                    </div>
                                    <div className="p-4 space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="space-y-1.5 flex-1">
                                                <div className="h-2.5 w-4/5 rounded-sm bg-app-primary/85" />
                                                <div className="h-1.5 w-3/5 rounded-full bg-app-muted/60" />
                                            </div>
                                            <span className="h-6 w-14 rounded-md bg-teal/20 border border-teal/40" />
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                            <span className="h-10 rounded-md bg-app-elevated border border-app-border" />
                                            <span className="h-10 rounded-md bg-app-elevated border border-app-border" />
                                            <span className="h-10 rounded-md bg-app-elevated border border-app-border" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* 3. Real 7-Theme Templates Library */}
                <ThemeTemplatesSection />
            </div>
        </AppLayout>
    );
}
