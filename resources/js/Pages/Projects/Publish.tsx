import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import axios from 'axios';
import AppLayout from '@/Layouts/AppLayout';
import Icon from '@/Components/Icon';
import Badge from '@/Components/Badge';
import Thumbnail from '@/Components/Thumbnail';
import { getThemeTokens } from '@/types/theme';
import PublishReadinessCard from '@/Components/Publish/PublishReadinessCard';
import PagesAndSeoManager from '@/Components/Publish/PagesAndSeoManager';
import CustomDomainsPanel from '@/Components/Publish/CustomDomainsPanel';
import {
    CustomDomainRecord,
    ImageAssetOption,
    PlatformConfig,
    ReadinessReport,
    SitePageConfig,
} from '@/Components/Publish/types';

interface Project {
    id: number;
    name: string;
    city: string;
    category: string;
    description?: string | null;
    slug: string;
    is_published: boolean;
    published_at?: string | null;
    status: string;
    kind: string;
    theme_settings?: {
        theme?: string;
        color?: string;
        font?: string;
        spacing?: number;
    } | null;
}

interface PublishProps {
    project: Project;
    pages?: SitePageConfig[];
    readiness: ReadinessReport;
    domains?: CustomDomainRecord[];
    imageAssets?: ImageAssetOption[];
    publicUrl: string;
    fallbackPathUrl: string;
    sitemapUrl: string;
    slugRedirects?: Array<{ old_slug: string; new_slug: string }>;
    platformConfig: PlatformConfig;
}

export default function Publish({
    project,
    pages = [],
    readiness,
    domains = [],
    imageAssets = [],
    publicUrl,
    fallbackPathUrl,
    sitemapUrl,
    slugRedirects = [],
    platformConfig,
}: PublishProps) {
    const [copied, setCopied] = useState(false);
    const [activeTab, setActiveTab] = useState<'overview' | 'pages' | 'domains'>('overview');
    const [slugStatus, setSlugStatus] = useState<{ checked: boolean; valid?: boolean; message?: string }>({
        checked: false,
    });

    const { data, setData, post, processing, errors } = useForm({
        slug: project.slug,
    });

    const websiteThemeTokens = getThemeTokens(project.theme_settings?.theme);

    const handlePublish = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('projects.publish-site', project.id));
    };

    const handleUnpublish = () => {
        if (confirm('Unpublish this website? Visitors will immediately see a 404 until you republish.')) {
            post(route('projects.unpublish-site', project.id));
        }
    };

    const handleRestoreSnapshot = () => {
        if (confirm('Restore the previously published version of your live website?')) {
            router.post(route('projects.restore-snapshot', project.id), {}, { preserveScroll: true });
        }
    };

    const handleCheckSlug = async () => {
        if (!data.slug.trim()) return;
        try {
            const res = await axios.get(route('projects.check-slug', project.id), {
                params: { slug: data.slug },
            });
            setSlugStatus({
                checked: true,
                valid: Boolean(res.data?.valid),
                message: res.data?.valid ? 'This web address is available.' : res.data?.error || 'Unavailable.',
            });
            if (res.data?.slug && res.data.slug !== data.slug) {
                setData('slug', res.data.slug);
            }
        } catch {
            setSlugStatus({ checked: true, valid: false, message: 'Unable to check availability right now.' });
        }
    };

    const currentHostUrl = `${window.location.origin}/sites/${data.slug || project.slug}`;
    const slugChangedWhilePublished = project.is_published && data.slug.trim() !== '' && data.slug.trim() !== project.slug;

    const handleCopy = () => {
        navigator.clipboard?.writeText(publicUrl || currentHostUrl).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 3000);
        });
    };

    const pageErrors = errors as Record<string, string>;

    return (
        <AppLayout title="Publish & Deliver" breadcrumb="Publish">
            <Head title={`Publish — ${project.name}`} />

            <div className="mx-auto max-w-6xl space-y-6">
                {/* Header & Unsaved Working Draft Banner */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="font-heading text-2xl font-bold text-app-primary tracking-tight">
                            Publish &amp; Website Delivery
                        </h1>
                        <p className="text-xs text-app-secondary mt-1">
                            Manage live publication status, pages, SEO metadata, web address, and custom domains.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link
                            href={route('projects.editor', project.id)}
                            className="inline-flex min-h-[40px] items-center rounded-lg border border-app-border bg-app-surface px-4 text-xs font-semibold text-app-primary hover:bg-app-elevated"
                        >
                            ← Back to editor
                        </Link>
                        {project.is_published && (
                            <a
                                href={fallbackPathUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-app-accent px-4 text-xs font-semibold text-app-accent-text hover:opacity-90"
                            >
                                View live website
                                <Icon name="external" className="h-3.5 w-3.5" />
                            </a>
                        )}
                    </div>
                </div>

                {project.is_published && readiness.has_unpublished_changes && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-amber-950">
                            <strong>Unpublished draft changes detected.</strong> Visitors still see your previously approved published snapshot until you republish.
                        </div>
                        <button
                            type="button"
                            onClick={handlePublish}
                            disabled={processing || !readiness.can_publish}
                            className="px-4 py-1.5 rounded-lg bg-deep-navy text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                        >
                            Republish latest edits
                        </button>
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-[360px_1fr] items-start">
                    {/* Left Control Column */}
                    <div className="rounded-xl border border-app-border bg-app-surface shadow-sm overflow-hidden">
                        <Thumbnail kind={project.kind || 'general'} name={project.name} large />
                        <div className="p-5 sm:p-6 space-y-5">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <h2 className="text-lg font-bold text-app-primary truncate">{project.name}</h2>
                                    <p className="text-xs text-app-secondary mt-0.5 truncate">
                                        {project.category} · {project.city}
                                    </p>
                                </div>
                                <Badge status={project.is_published ? 'Published' : 'Draft'} />
                            </div>

                            {project.published_at && (
                                <p className="text-[11px] font-mono text-app-muted">
                                    Last published: {project.published_at}
                                </p>
                            )}

                            <div className="rounded-lg bg-app-elevated p-3 border border-app-border">
                                <div className="text-[10.5px] font-mono uppercase tracking-wider text-app-muted">
                                    Customer Website Theme
                                </div>
                                <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-app-primary">
                                    <span
                                        className="h-2.5 w-2.5 rounded-full ring-1 ring-app-border shrink-0"
                                        style={{ backgroundColor: websiteThemeTokens.accentPrimary }}
                                    />
                                    <span className="truncate">{websiteThemeTokens.name}</span>
                                </div>
                            </div>

                            {/* Slug & Primary Publish Action */}
                            <form onSubmit={handlePublish} className="space-y-4">
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-[11px] font-mono uppercase tracking-wider text-app-secondary">
                                            Website Address (Slug)
                                        </label>
                                        <button
                                            type="button"
                                            onClick={handleCheckSlug}
                                            className="text-[11px] font-semibold text-teal-ink hover:underline"
                                        >
                                            Check availability
                                        </button>
                                    </div>
                                    <div className="flex items-center rounded-lg border border-app-border bg-app-elevated px-2.5 focus-within:ring-2 focus-within:ring-app-accent">
                                        <span className="text-[11px] font-mono text-app-muted select-none">
                                            /sites/
                                        </span>
                                        <input
                                            type="text"
                                            value={data.slug}
                                            onChange={(e) => {
                                                setSlugStatus({ checked: false });
                                                setData(
                                                    'slug',
                                                    e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')
                                                );
                                            }}
                                            className="min-h-[38px] flex-1 border-0 bg-transparent px-1 font-mono text-xs text-app-primary outline-none focus:ring-0"
                                            required
                                        />
                                    </div>
                                    {errors.slug && <p className="mt-1 text-xs text-red-600">{errors.slug}</p>}
                                    {slugStatus.checked && (
                                        <p className={`mt-1 text-[11.5px] ${slugStatus.valid ? 'text-emerald-700' : 'text-red-600'}`}>
                                            {slugStatus.message}
                                        </p>
                                    )}
                                    {slugChangedWhilePublished && (
                                        <p className="mt-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                                            Changing an already-published slug creates a 301 redirect from <span className="font-mono">/sites/{project.slug}</span>.
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing || !data.slug.trim() || !readiness.can_publish}
                                    className="w-full inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-app-accent px-5 text-xs sm:text-sm font-semibold text-app-accent-text shadow-sm hover:opacity-90 disabled:opacity-50"
                                >
                                    {project.is_published
                                        ? readiness.has_unpublished_changes
                                            ? 'Republish updated website'
                                            : 'Save & refresh live site'
                                        : 'Publish website now'}
                                </button>
                            </form>

                            {project.is_published && (
                                <div className="space-y-2.5 pt-2 border-t border-app-border">
                                    <div className="flex gap-2">
                                        <a
                                            href={fallbackPathUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-app-border bg-app-elevated px-3 text-xs font-semibold text-app-primary hover:bg-app-surface"
                                        >
                                            Open site ↗
                                        </a>
                                        <button
                                            type="button"
                                            onClick={handleCopy}
                                            className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-app-border bg-app-surface px-3.5 text-xs font-medium text-app-primary hover:bg-app-elevated"
                                        >
                                            {copied ? 'Copied!' : 'Copy link'}
                                        </button>
                                    </div>

                                    {readiness.has_previous_snapshot && (
                                        <button
                                            type="button"
                                            onClick={handleRestoreSnapshot}
                                            className="w-full text-center text-xs text-app-secondary hover:text-app-primary hover:underline py-1"
                                        >
                                            Restore previous published version
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={handleUnpublish}
                                        className="w-full text-center text-xs text-red-600 hover:underline pt-1 font-medium"
                                    >
                                        Unpublish website
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Tabbed Workspace */}
                    <div className="space-y-5 min-w-0">
                        <nav
                            aria-label="Publishing sections"
                            className="flex flex-wrap gap-1.5 border-b border-app-border pb-3"
                        >
                            {[
                                { id: 'overview', label: `Readiness (${readiness.passed_count}/${readiness.total_count})` },
                                { id: 'pages', label: `Pages & SEO (${pages.length})` },
                                { id: 'domains', label: `Domains (${domains.length})` },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id as any)}
                                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                                        activeTab === tab.id
                                            ? 'bg-deep-navy text-white'
                                            : 'bg-app-surface border border-app-border text-app-secondary hover:text-app-primary'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </nav>

                        {activeTab === 'overview' && (
                            <div className="space-y-5">
                                <PublishReadinessCard projectId={project.id} readiness={readiness} />

                                {slugRedirects.length > 0 && (
                                    <div className="rounded-xl border border-app-border bg-app-surface p-5 space-y-2">
                                        <h4 className="font-heading text-sm font-bold text-app-primary">
                                            Active Old-Slug 301 Redirects
                                        </h4>
                                        <div className="space-y-1">
                                            {slugRedirects.map((r, i) => (
                                                <p key={i} className="font-mono text-xs text-app-secondary">
                                                    /sites/{r.old_slug} → /sites/{r.new_slug}
                                                </p>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'pages' && (
                            <PagesAndSeoManager
                                projectId={project.id}
                                projectName={project.name}
                                projectCity={project.city}
                                projectDescription={project.description}
                                siteSlug={project.slug}
                                isPublished={project.is_published}
                                pages={pages}
                                imageAssets={imageAssets}
                                sitemapUrl={sitemapUrl}
                            />
                        )}

                        {activeTab === 'domains' && (
                            <CustomDomainsPanel
                                projectId={project.id}
                                domains={domains}
                                fallbackPathUrl={fallbackPathUrl}
                                platformConfig={platformConfig}
                                domainErrors={pageErrors}
                            />
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
