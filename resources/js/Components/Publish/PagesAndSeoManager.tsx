import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { ImageAssetOption, SitePageConfig } from './types';

interface PagesAndSeoManagerProps {
    projectId: number;
    projectName: string;
    projectCity: string;
    projectDescription?: string | null;
    siteSlug: string;
    isPublished: boolean;
    pages: SitePageConfig[];
    imageAssets: ImageAssetOption[];
    sitemapUrl: string;
}

export default function PagesAndSeoManager({
    projectId,
    projectName,
    projectCity,
    projectDescription,
    siteSlug,
    isPublished,
    pages,
    imageAssets,
    sitemapUrl,
}: PagesAndSeoManagerProps) {
    const [selectedPageDbId, setSelectedPageDbId] = useState<number>(pages[0]?.db_id || 0);
    const activePage = pages.find((p) => p.db_id === selectedPageDbId) || pages[0];

    const [newTitle, setNewTitle] = useState('');
    const [newSlug, setNewSlug] = useState('');
    const [addingPage, setAddingPage] = useState(false);

    const [title, setTitle] = useState(activePage?.title || '');
    const [slug, setSlug] = useState(activePage?.slug || '');
    const [showInNav, setShowInNav] = useState(activePage?.show_in_nav !== false);
    const [pagePublished, setPagePublished] = useState(activePage?.is_published !== false);
    const [seoTitle, setSeoTitle] = useState(activePage?.seo_title || '');
    const [seoDescription, setSeoDescription] = useState(activePage?.seo_description || '');
    const [ogImageUrl, setOgImageUrl] = useState(activePage?.og_image_url || '');
    const [robotsIndex, setRobotsIndex] = useState(activePage?.robots_index !== false);
    const [savingPage, setSavingPage] = useState(false);

    const handleSelectPage = (p: SitePageConfig) => {
        if (!p.db_id) return;
        setSelectedPageDbId(p.db_id);
        setTitle(p.title);
        setSlug(p.slug);
        setShowInNav(p.show_in_nav !== false);
        setPagePublished(p.is_published !== false);
        setSeoTitle(p.seo_title || '');
        setSeoDescription(p.seo_description || '');
        setOgImageUrl(p.og_image_url || '');
        setRobotsIndex(p.robots_index !== false);
    };

    const handleAddPage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;
        setAddingPage(true);
        router.post(
            route('projects.pages.store', projectId),
            {
                title: newTitle.trim(),
                slug: newSlug.trim() || undefined,
                sections: ['Story', 'Contact'],
                show_in_nav: true,
                is_published: true,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setNewTitle('');
                    setNewSlug('');
                },
                onFinish: () => setAddingPage(false),
            }
        );
    };

    const handleSavePage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!activePage?.db_id) return;
        setSavingPage(true);
        router.patch(
            route('projects.pages.update', [projectId, activePage.db_id]),
            {
                title,
                slug: activePage.slug === 'home' ? 'home' : slug,
                show_in_nav: showInNav,
                is_published: activePage.slug === 'home' ? true : pagePublished,
                seo_title: seoTitle || null,
                seo_description: seoDescription || null,
                og_image_url: ogImageUrl || null,
                robots_index: robotsIndex,
            },
            {
                preserveScroll: true,
                onFinish: () => setSavingPage(false),
            }
        );
    };

    const handleDeletePage = (p: SitePageConfig) => {
        if (!p.db_id || p.slug === 'home') return;
        if (!confirm(`Delete the page "${p.title}"?`)) return;
        router.delete(route('projects.pages.destroy', [projectId, p.db_id]), {
            preserveScroll: true,
        });
    };

    const effectivePreviewTitle =
        seoTitle.trim() ||
        (activePage?.slug === 'home'
            ? `${projectName} — ${projectCity}`
            : `${title || activePage?.title} — ${projectName}`);
    const effectivePreviewDesc =
        seoDescription.trim() || projectDescription || `${projectName} in ${projectCity}.`;
    const effectivePreviewUrl =
        activePage?.slug === 'home'
            ? `${window.location.origin}/sites/${siteSlug}`
            : `${window.location.origin}/sites/${siteSlug}/${slug || activePage?.slug}`;

    return (
        <div className="space-y-6">
            {/* Multi-page List & Quick Add */}
            <div className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 className="font-heading text-base font-bold text-app-primary">
                            Website Pages &amp; Navigation
                        </h3>
                        <p className="text-xs text-app-secondary mt-0.5">
                            Choose which pages appear in your public navigation and search sitemap. Republish after changes to update the live site.
                        </p>
                    </div>
                    {isPublished && (
                        <a
                            href={sitemapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-[11px] px-2.5 py-1 rounded border border-app-border bg-app-elevated text-teal-ink hover:underline"
                        >
                            sitemap.xml ↗
                        </a>
                    )}
                </div>

                <div className="flex flex-wrap gap-2">
                    {pages.map((p) => {
                        const isSelected = activePage?.db_id === p.db_id;
                        return (
                            <button
                                key={p.db_id ?? p.id}
                                type="button"
                                onClick={() => handleSelectPage(p)}
                                className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors ${
                                    isSelected
                                        ? 'border-teal bg-teal-tint/60 text-teal-ink font-semibold'
                                        : 'border-app-border bg-app-elevated/40 text-app-primary hover:bg-app-elevated'
                                }`}
                            >
                                <span>{p.title}</span>
                                <span className="font-mono text-[10px] text-app-muted">
                                    /{p.slug === 'home' ? '' : p.slug}
                                </span>
                                {p.is_published === false && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                        Draft
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                <form onSubmit={handleAddPage} className="grid grid-cols-1 sm:grid-cols-[1fr_180px_auto] gap-2 pt-2 border-t border-app-border">
                    <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Add page (e.g. About, Services, Portfolio)"
                        className="min-h-[38px] rounded-lg border border-app-border bg-app-elevated px-3 text-xs text-app-primary"
                    />
                    <input
                        type="text"
                        value={newSlug}
                        onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                        placeholder="Optional URL slug"
                        className="min-h-[38px] rounded-lg border border-app-border bg-app-elevated px-3 font-mono text-xs text-app-primary"
                    />
                    <button
                        type="submit"
                        disabled={addingPage || !newTitle.trim()}
                        className="min-h-[38px] px-4 rounded-lg bg-deep-navy text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                    >
                        {addingPage ? 'Adding…' : '+ Add page'}
                    </button>
                </form>
            </div>

            {/* Active Page SEO & Metadata Editor */}
            {activePage && (
                <form
                    onSubmit={handleSavePage}
                    className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-5"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-app-border pb-3">
                        <div>
                            <h4 className="font-heading text-sm font-bold text-app-primary">
                                Page Settings &amp; SEO — {activePage.title}
                            </h4>
                            <p className="text-[11.5px] font-mono text-app-muted mt-0.5">
                                {effectivePreviewUrl}
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            {isPublished && activePage.is_published !== false && (
                                <a
                                    href={effectivePreviewUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs font-semibold text-teal-ink hover:underline"
                                >
                                    Open page ↗
                                </a>
                            )}
                            {activePage.slug !== 'home' && (
                                <button
                                    type="button"
                                    onClick={() => handleDeletePage(activePage)}
                                    className="text-xs font-medium text-red-600 hover:underline px-2 py-1"
                                >
                                    Delete page
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-app-secondary mb-1">
                                Navigation Title
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="w-full min-h-[38px] rounded-lg border border-app-border bg-app-elevated px-3 text-xs text-app-primary"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-app-secondary mb-1">
                                Page URL Slug
                            </label>
                            <input
                                type="text"
                                value={activePage.slug === 'home' ? 'home (root)' : slug}
                                disabled={activePage.slug === 'home'}
                                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                                className="w-full min-h-[38px] rounded-lg border border-app-border bg-app-elevated px-3 font-mono text-xs text-app-primary disabled:opacity-60"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-5 text-xs">
                        <label className="inline-flex items-center gap-2 text-app-primary cursor-pointer">
                            <input
                                type="checkbox"
                                checked={showInNav}
                                onChange={(e) => setShowInNav(e.target.checked)}
                                className="rounded border-app-border text-teal focus:ring-teal"
                            />
                            Show in header &amp; footer navigation
                        </label>
                        {activePage.slug !== 'home' && (
                            <label className="inline-flex items-center gap-2 text-app-primary cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={pagePublished}
                                    onChange={(e) => setPagePublished(e.target.checked)}
                                    className="rounded border-app-border text-teal focus:ring-teal"
                                />
                                Published (visible to public visitors)
                            </label>
                        )}
                        <label className="inline-flex items-center gap-2 text-app-primary cursor-pointer">
                            <input
                                type="checkbox"
                                checked={robotsIndex}
                                onChange={(e) => setRobotsIndex(e.target.checked)}
                                className="rounded border-app-border text-teal focus:ring-teal"
                            />
                            Allow search engine indexing (robots index)
                        </label>
                    </div>

                    <div className="space-y-3 border-t border-app-border pt-4">
                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-app-secondary mb-1">
                                SEO Title
                            </label>
                            <input
                                type="text"
                                value={seoTitle}
                                onChange={(e) => setSeoTitle(e.target.value)}
                                placeholder={effectivePreviewTitle}
                                maxLength={180}
                                className="w-full min-h-[38px] rounded-lg border border-app-border bg-app-elevated px-3 text-xs text-app-primary"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-app-secondary mb-1">
                                Meta Description (up to 160 chars recommended)
                            </label>
                            <textarea
                                rows={2}
                                value={seoDescription}
                                onChange={(e) => setSeoDescription(e.target.value)}
                                placeholder={effectivePreviewDesc}
                                maxLength={320}
                                className="w-full rounded-lg border border-app-border bg-app-elevated px-3 py-2 text-xs text-app-primary"
                            />
                        </div>

                        {imageAssets.length > 0 && (
                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-app-secondary mb-1">
                                    Open Graph Social Preview Image
                                </label>
                                <select
                                    value={ogImageUrl}
                                    onChange={(e) => setOgImageUrl(e.target.value)}
                                    className="w-full min-h-[38px] rounded-lg border border-app-border bg-app-elevated px-3 text-xs text-app-primary"
                                >
                                    <option value="">Automatic (Hero or Gallery photo)</option>
                                    {imageAssets.map((img) => (
                                        <option key={img.id} value={img.url}>
                                            {img.title} ({img.category || 'image'})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>

                    {/* Google Search Snippet Preview */}
                    <div className="rounded-lg border border-app-border bg-white p-4 space-y-1">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                            Search Result Preview
                        </span>
                        <p className="text-[11px] text-emerald-700 truncate font-mono">
                            {effectivePreviewUrl}
                        </p>
                        <p className="text-sm font-semibold text-blue-700 truncate">
                            {effectivePreviewTitle}
                        </p>
                        <p className="text-xs text-slate-600 line-clamp-2">
                            {effectivePreviewDesc}
                        </p>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={savingPage}
                            className="min-h-[38px] px-5 rounded-lg bg-deep-navy text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                        >
                            {savingPage ? 'Saving…' : 'Save page & SEO settings'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
