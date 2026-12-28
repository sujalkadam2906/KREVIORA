import React, { useRef, useState } from 'react';
import {
    DesignBlueprint,
    HeroVariant,
    OfferingsVariant,
    StoryVariant,
    GalleryVariant,
    WEBSITE_THEMES,
    WebsiteThemeId,
    normalizeThemeId,
} from '@/types/theme';
import {
    ADDABLE_SECTIONS,
    AssetInventorySummary,
    EditorToolTab,
    ImageAsset,
    QualityReport,
    SitePageConfig,
} from './types';

interface EditorSidebarProps {
    activeTab: EditorToolTab;
    onTabChange: (tab: EditorToolTab) => void;
    // Pages & Sections
    pages: SitePageConfig[];
    activePageId: string;
    onSelectPage: (id: string) => void;
    onAddPage: (title: string) => void;
    onUpdatePage?: (id: string, patch: Partial<SitePageConfig>) => void;
    onDeletePage?: (id: string) => void;
    onMovePage?: (id: string, dir: -1 | 1) => void;
    sections: string[];
    hiddenSections: string[];
    selectedSection: string;
    onSelectSection: (sec: string) => void;
    onMoveSection: (index: number, dir: -1 | 1) => void;
    onToggleSectionVisibility: (sec: string) => void;
    onAddSection: (sec: string) => void;
    onRemoveSection: (sec: string) => void;
    // Media
    assets: ImageAsset[];
    assetInventory?: AssetInventorySummary;
    imageUsageMap: Record<string, string[]>;
    isUploading: boolean;
    onUploadImage: (file: File) => void;
    onAssignAssetToHero: (url: string) => void;
    onAddAssetToGallery: (asset: ImageAsset) => void;
    // Brand & Theme
    activeTheme: WebsiteThemeId;
    blueprint: DesignBlueprint;
    onThemeChange: (id: WebsiteThemeId) => void;
    onBlueprintChange: (patch: Partial<DesignBlueprint>) => void;
    // Quality
    qualityReport: QualityReport;
    onFixDuplicates: () => void;
    onHideEmptySections: () => void;
    // AI Assistant
    aiConfigured: boolean;
    aiBusy: boolean;
    aiSuggestion: string | null;
    canRevertAi: boolean;
    onRunAiCommand: (prompt: string, targetElement?: string) => void;
    onRevertAi: () => void;
}

const TOOL_TABS: { id: EditorToolTab; label: string; icon: string }[] = [
    { id: 'sections', label: 'Sections', icon: 'view_agenda' },
    { id: 'media', label: 'Media', icon: 'photo_library' },
    { id: 'brand', label: 'Theme', icon: 'palette' },
    { id: 'quality', label: 'Quality', icon: 'verified' },
    { id: 'ai', label: 'AI Edit', icon: 'auto_awesome' },
];

const AI_PRESET_PROMPTS = [
    { label: 'Make section more premium', prompt: 'Make this section feel more refined, editorial, and premium using verified facts.' },
    { label: 'Make layout modern & clean', prompt: 'Make this section feel modern, concise, and clean.' },
    { label: 'Strengthen CTA copy', prompt: 'Improve the call-to-action button label to drive customer inquiries.', element: 'cta' },
    { label: 'Rewrite copy concisely', prompt: 'Rewrite this copy professionally while preserving every confirmed fact.', element: 'subheading' },
];

export default function EditorSidebar({
    activeTab,
    onTabChange,
    pages,
    activePageId,
    onSelectPage,
    onAddPage,
    onUpdatePage,
    onDeletePage,
    onMovePage,
    sections,
    hiddenSections,
    selectedSection,
    onSelectSection,
    onMoveSection,
    onToggleSectionVisibility,
    onAddSection,
    onRemoveSection,
    assets,
    assetInventory,
    imageUsageMap,
    isUploading,
    onUploadImage,
    onAssignAssetToHero,
    onAddAssetToGallery,
    activeTheme,
    blueprint,
    onThemeChange,
    onBlueprintChange,
    qualityReport,
    onFixDuplicates,
    onHideEmptySections,
    aiConfigured,
    aiBusy,
    aiSuggestion,
    canRevertAi,
    onRunAiCommand,
    onRevertAi,
}: EditorSidebarProps) {
    const fileRef = useRef<HTMLInputElement>(null);
    const [newPageTitle, setNewPageTitle] = useState('');
    const [showAddSection, setShowAddSection] = useState(false);
    const [aiInput, setAiInput] = useState('');

    const missingSections = ADDABLE_SECTIONS.filter((s) => !sections.includes(s));

    const handleSubmitAi = (e: React.FormEvent) => {
        e.preventDefault();
        if (!aiInput.trim() || aiBusy) return;
        onRunAiCommand(aiInput.trim());
    };

    return (
        <aside className="w-full lg:w-[300px] lg:shrink-0 flex-1 lg:flex-initial bg-app-surface lg:border-r border-app-border flex flex-col min-h-0">
            {/* Compact Horizontal Tool Switcher */}
            <nav
                aria-label="Editor tools"
                className="grid grid-cols-5 border-b border-app-border bg-app-elevated/50 p-1 gap-0.5 shrink-0"
            >
                {TOOL_TABS.map((t) => {
                    const active = activeTab === t.id;
                    return (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => onTabChange(t.id)}
                            className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-md font-label text-[10.5px] font-medium transition-colors ${
                                active
                                    ? 'bg-app-surface text-teal-ink [[data-theme=midnight-pro]_&]:text-teal font-semibold shadow-xs border border-app-border'
                                    : 'text-app-secondary hover:text-app-primary border border-transparent'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                                {t.icon}
                            </span>
                            <span className="truncate max-w-full">{t.label}</span>
                        </button>
                    );
                })}
            </nav>

            {/* Tool Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
                {/* 1. PAGES & SECTIONS */}
                {activeTab === 'sections' && (
                    <div className="space-y-5">
                        {/* Persistent Multi-Page Management */}
                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <span className="font-mono text-[10px] uppercase tracking-wider text-app-muted">
                                    Website Pages ({pages.length})
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {pages.map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => onSelectPage(p.id)}
                                        className={`px-2.5 py-1 rounded-md border font-label text-[12px] font-medium transition-colors flex items-center gap-1.5 ${
                                            activePageId === p.id
                                                ? 'bg-teal-tint border-teal text-teal-ink font-semibold'
                                                : 'bg-app-surface border-app-border text-app-secondary hover:text-app-primary'
                                        }`}
                                    >
                                        <span>{p.title}</span>
                                        {p.is_published === false && (
                                            <span className="text-[9.5px] uppercase font-mono opacity-75">Draft</span>
                                        )}
                                    </button>
                                ))}
                            </div>

                            {(() => {
                                const activePageObj = pages.find((p) => p.id === activePageId);
                                if (!activePageObj || !onUpdatePage) return null;
                                const isHome = activePageObj.slug === 'home' || activePageObj.id === 'home';
                                return (
                                    <div className="rounded-lg border border-app-border bg-app-elevated/60 p-2.5 space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-[10px] uppercase tracking-wider text-app-muted truncate">
                                                Page: {isHome ? '/' : `/${activePageObj.slug}`}
                                            </span>
                                            <div className="flex items-center gap-1">
                                                {onMovePage && !isHome && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => onMovePage(activePageObj.id, -1)}
                                                            aria-label="Move page earlier"
                                                            className="p-0.5 rounded text-app-muted hover:text-app-primary"
                                                        >
                                                            <span className="material-symbols-outlined text-[14px]">chevron_left</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => onMovePage(activePageObj.id, 1)}
                                                            aria-label="Move page later"
                                                            className="p-0.5 rounded text-app-muted hover:text-app-primary"
                                                        >
                                                            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                                                        </button>
                                                    </>
                                                )}
                                                {onDeletePage && !isHome && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onDeletePage(activePageObj.id)}
                                                        aria-label={`Delete ${activePageObj.title} page`}
                                                        className="p-0.5 rounded text-app-muted hover:text-error"
                                                    >
                                                        <span className="material-symbols-outlined text-[14px]">delete</span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-1.5">
                                            <input
                                                type="text"
                                                value={activePageObj.title}
                                                onChange={(e) => onUpdatePage(activePageObj.id, { title: e.target.value })}
                                                aria-label="Active page title"
                                                placeholder="Page title"
                                                className="min-h-[28px] rounded border border-app-border bg-app-surface px-2 font-body text-[11.5px] text-app-primary"
                                            />
                                            <input
                                                type="text"
                                                value={isHome ? 'home' : activePageObj.slug}
                                                disabled={isHome}
                                                onChange={(e) =>
                                                    onUpdatePage(activePageObj.id, {
                                                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                                                    })
                                                }
                                                aria-label="Active page slug"
                                                placeholder="slug"
                                                className="min-h-[28px] rounded border border-app-border bg-app-surface px-2 font-mono text-[11px] text-app-primary disabled:opacity-50"
                                            />
                                        </div>

                                        <div className="flex items-center justify-between gap-2 text-[11px]">
                                            <label className="inline-flex items-center gap-1.5 text-app-secondary cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={activePageObj.show_in_nav !== false}
                                                    onChange={(e) =>
                                                        onUpdatePage(activePageObj.id, { show_in_nav: e.target.checked })
                                                    }
                                                    className="rounded border-app-border text-teal focus:ring-teal"
                                                />
                                                Show in nav
                                            </label>
                                            {!isHome && (
                                                <label className="inline-flex items-center gap-1.5 text-app-secondary cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={activePageObj.is_published !== false}
                                                        onChange={(e) =>
                                                            onUpdatePage(activePageObj.id, { is_published: e.target.checked })
                                                        }
                                                        className="rounded border-app-border text-teal focus:ring-teal"
                                                    />
                                                    Public
                                                </label>
                                            )}
                                        </div>
                                    </div>
                                );
                            })()}

                            <div className="flex items-center gap-1.5">
                                <input
                                    type="text"
                                    value={newPageTitle}
                                    onChange={(e) => setNewPageTitle(e.target.value)}
                                    placeholder="Add page (e.g. About, Menu)"
                                    aria-label="New website page name"
                                    className="flex-1 min-h-[32px] rounded-md border border-app-border bg-app-surface px-2.5 font-body text-[12px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!newPageTitle.trim()) return;
                                        onAddPage(newPageTitle.trim());
                                        setNewPageTitle('');
                                    }}
                                    className="px-2.5 min-h-[32px] rounded-md border border-app-border bg-app-elevated font-label text-[11.5px] font-medium text-app-primary hover:bg-app-surface"
                                >
                                    Add
                                </button>
                            </div>
                        </div>

                        {/* Section List */}
                        <div className="space-y-2 border-t border-app-border pt-4">
                            <div className="flex items-center justify-between">
                                <span className="font-mono text-[10px] uppercase tracking-wider text-app-muted">
                                    Page sections ({sections.length})
                                </span>
                                {missingSections.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setShowAddSection((v) => !v)}
                                        className="font-label text-[11.5px] font-semibold text-teal-ink [[data-theme=midnight-pro]_&]:text-teal hover:underline"
                                    >
                                        {showAddSection ? 'Done' : '+ Add section'}
                                    </button>
                                )}
                            </div>

                            {showAddSection && missingSections.length > 0 && (
                                <div className="rounded-lg border border-teal/30 bg-teal-tint/40 p-2.5 flex flex-wrap gap-1.5">
                                    {missingSections.map((sec) => (
                                        <button
                                            key={sec}
                                            type="button"
                                            onClick={() => {
                                                onAddSection(sec);
                                                setShowAddSection(false);
                                            }}
                                            className="px-2.5 py-1 rounded-md bg-app-surface border border-app-border font-label text-[11.5px] font-medium text-app-primary hover:border-teal"
                                        >
                                            + {sec}
                                        </button>
                                    ))}
                                </div>
                            )}

                            <ul className="space-y-1.5">
                                {sections.map((sec, idx) => {
                                    const isSelected = selectedSection === sec;
                                    const isHidden = hiddenSections.includes(sec);

                                    return (
                                        <li
                                            key={sec}
                                            className={`group rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                                                isSelected
                                                    ? 'border-teal bg-teal-tint/60'
                                                    : 'border-app-border bg-app-surface hover:bg-app-elevated/60'
                                            }`}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => onSelectSection(sec)}
                                                className={`flex-1 min-w-0 text-left font-label text-[12.5px] truncate ${
                                                    isHidden
                                                        ? 'text-app-muted line-through'
                                                        : isSelected
                                                          ? 'text-deep-navy font-semibold [[data-theme=midnight-pro]_&]:text-app-primary'
                                                          : 'text-app-primary font-medium'
                                                }`}
                                            >
                                                {sec}
                                            </button>

                                            <div className="flex items-center gap-0.5 shrink-0">
                                                <button
                                                    type="button"
                                                    disabled={idx === 0}
                                                    onClick={() => onMoveSection(idx, -1)}
                                                    aria-label={`Move ${sec} up`}
                                                    className="p-1 rounded text-app-muted hover:text-app-primary disabled:opacity-25"
                                                >
                                                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">arrow_upward</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={idx === sections.length - 1}
                                                    onClick={() => onMoveSection(idx, 1)}
                                                    aria-label={`Move ${sec} down`}
                                                    className="p-1 rounded text-app-muted hover:text-app-primary disabled:opacity-25"
                                                >
                                                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">arrow_downward</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onToggleSectionVisibility(sec)}
                                                    aria-label={isHidden ? `Show ${sec}` : `Hide ${sec}`}
                                                    className="p-1 rounded text-app-muted hover:text-app-primary"
                                                >
                                                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                                                        {isHidden ? 'visibility_off' : 'visibility'}
                                                    </span>
                                                </button>
                                                {sec !== 'Hero' && sec !== 'Contact' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onRemoveSection(sec)}
                                                        aria-label={`Remove ${sec}`}
                                                        className="p-1 rounded text-app-muted hover:text-error"
                                                    >
                                                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">close</span>
                                                    </button>
                                                )}
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </div>
                )}

                {/* 2. MEDIA & ASSET INTELLIGENCE */}
                {activeTab === 'media' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <h3 className="font-title text-[14px] font-semibold text-app-primary">
                                    Project media ({assets.length})
                                </h3>
                                <p className="font-body text-[11.5px] text-app-secondary">
                                    Usage badges prevent accidental photo repetition.
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={isUploading}
                                onClick={() => fileRef.current?.click()}
                                className="px-3 py-1.5 rounded-md bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[12px] font-semibold hover:bg-app-accent-hover disabled:opacity-50"
                            >
                                {isUploading ? 'Uploading…' : 'Upload'}
                            </button>
                            <input
                                ref={fileRef}
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp"
                                className="sr-only"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) onUploadImage(file);
                                    e.target.value = '';
                                }}
                            />
                        </div>

                        {assetInventory && assetInventory.exact_duplicate_count > 0 && (
                            <p className="rounded-lg border border-app-warning/30 bg-app-warning-bg px-3 py-2 font-body text-[11.5px] text-app-warning">
                                {assetInventory.exact_duplicate_count} exact SHA-256 duplicate asset(s) detected in uploads.
                            </p>
                        )}

                        {assets.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-app-border p-5 text-center space-y-2">
                                <p className="font-body text-[12.5px] text-app-secondary">
                                    No usable images uploaded yet. Upload your own business photos so nothing generic is placed.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {assets.map((asset) => {
                                    const usedIn = imageUsageMap[asset.url] || [];
                                    return (
                                        <div
                                            key={asset.id}
                                            className="rounded-lg border border-app-border bg-app-surface p-2.5 space-y-2"
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <img
                                                    src={asset.url}
                                                    alt={asset.title || asset.file_name}
                                                    className="w-14 h-12 rounded object-cover border border-app-border shrink-0"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <p className="font-label text-[12px] font-medium text-app-primary truncate">
                                                        {asset.title || asset.file_name}
                                                    </p>
                                                    <p className="font-mono text-[10px] text-app-muted truncate">
                                                        {asset.category || 'photo'}
                                                        {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ''}
                                                    </p>
                                                    {usedIn.length > 0 && (
                                                        <p className="font-mono text-[10px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal truncate">
                                                            Used in: {usedIn.join(', ')}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => onAssignAssetToHero(asset.url)}
                                                    className="px-2 py-1 rounded border border-app-border bg-app-elevated font-label text-[11px] font-medium text-app-primary hover:border-teal"
                                                >
                                                    Set as Hero
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onAddAssetToGallery(asset)}
                                                    className="px-2 py-1 rounded border border-app-border bg-app-elevated font-label text-[11px] font-medium text-app-primary hover:border-teal"
                                                >
                                                    Add to Gallery
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* 3. THEME & BLUEPRINT DIRECTION */}
                {activeTab === 'brand' && (
                    <div className="space-y-5">
                        <div className="space-y-2">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-app-muted">
                                Customer Website Theme
                            </span>
                            <div className="space-y-1.5">
                                {Object.values(WEBSITE_THEMES)
                                    .filter((t) => t.id !== 'midnight' && t.id !== 'midnight-pro')
                                    .map((t) => {
                                        const active = normalizeThemeId(activeTheme) === t.id;
                                        return (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => onThemeChange(t.id)}
                                            className={`w-full rounded-lg border px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors ${
                                                active
                                                    ? 'border-teal bg-teal-tint/50'
                                                    : 'border-app-border bg-app-surface hover:bg-app-elevated/60'
                                            }`}
                                        >
                                            <div className="min-w-0">
                                                <p className="font-label text-[12.5px] font-semibold text-app-primary truncate">
                                                    {t.name}
                                                </p>
                                                <p className="font-body text-[11px] text-app-secondary truncate">
                                                    {t.tagline}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: t.bgCanvas }} />
                                                <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: t.accentPrimary }} />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-3 border-t border-app-border pt-4">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-app-muted">
                                Layout Variants
                            </span>

                            <div>
                                <label className="block font-label text-[11.5px] font-medium text-app-secondary mb-1">
                                    Hero composition
                                </label>
                                <select
                                    value={blueprint.hero_variant}
                                    onChange={(e) => onBlueprintChange({ hero_variant: e.target.value as HeroVariant })}
                                    className="w-full rounded-md border border-app-border bg-app-surface px-2.5 py-1.5 font-body text-[12.5px] text-app-primary"
                                >
                                    <option value="split-editorial">Split editorial</option>
                                    <option value="full-bleed-overlay">Full-bleed visual overlay</option>
                                    <option value="showcase-frame">Centered showcase frame</option>
                                    <option value="centered-typographic">Centered typographic</option>
                                    <option value="minimal-b2b">Minimal structured B2B</option>
                                </select>
                            </div>

                            <div>
                                <label className="block font-label text-[11.5px] font-medium text-app-secondary mb-1">
                                    Offerings layout
                                </label>
                                <select
                                    value={blueprint.offerings_variant}
                                    onChange={(e) => onBlueprintChange({ offerings_variant: e.target.value as OfferingsVariant })}
                                    className="w-full rounded-md border border-app-border bg-app-surface px-2.5 py-1.5 font-body text-[12.5px] text-app-primary"
                                >
                                    <option value="editorial-cards">Editorial cards</option>
                                    <option value="menu-grid">Menu &amp; specialties grid</option>
                                    <option value="capability-rows">Capability rows</option>
                                    <option value="spec-table">Specification table</option>
                                </select>
                            </div>

                            <div>
                                <label className="block font-label text-[11.5px] font-medium text-app-secondary mb-1">
                                    Story presentation
                                </label>
                                <select
                                    value={blueprint.story_variant}
                                    onChange={(e) => onBlueprintChange({ story_variant: e.target.value as StoryVariant })}
                                    className="w-full rounded-md border border-app-border bg-app-surface px-2.5 py-1.5 font-body text-[12.5px] text-app-primary"
                                >
                                    <option value="founder-split">Founder / Heritage split</option>
                                    <option value="editorial-pullquote">Editorial pullquote</option>
                                    <option value="timeline-stats">Timeline &amp; milestones</option>
                                </select>
                            </div>

                            <div>
                                <label className="block font-label text-[11.5px] font-medium text-app-secondary mb-1">
                                    Gallery format
                                </label>
                                <select
                                    value={blueprint.gallery_variant}
                                    onChange={(e) => onBlueprintChange({ gallery_variant: e.target.value as GalleryVariant })}
                                    className="w-full rounded-md border border-app-border bg-app-surface px-2.5 py-1.5 font-body text-[12.5px] text-app-primary"
                                >
                                    <option value="clean-grid">Clean grid</option>
                                    <option value="bento-masonry">Bento showcase</option>
                                    <option value="filmstrip">Horizontal filmstrip</option>
                                </select>
                            </div>

                            <div>
                                <label className="block font-label text-[11.5px] font-medium text-app-secondary mb-1">
                                    Button corner style
                                </label>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {(['solid', 'pill', 'sharp'] as const).map((st) => (
                                        <button
                                            key={st}
                                            type="button"
                                            onClick={() =>
                                                onBlueprintChange({
                                                    cta_strategy: { ...blueprint.cta_strategy, style: st },
                                                })
                                            }
                                            className={`py-1.5 rounded border font-label text-[11.5px] capitalize ${
                                                blueprint.cta_strategy.style === st
                                                    ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy border-app-accent font-semibold'
                                                    : 'bg-app-surface border-app-border text-app-secondary'
                                            }`}
                                        >
                                            {st}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 4. REAL QUALITY EVALUATION */}
                {activeTab === 'quality' && (
                    <div className="space-y-4">
                        <div className="rounded-lg border border-app-border bg-app-elevated/60 p-3 space-y-1">
                            <div className="flex items-center justify-between">
                                <span className="font-title text-[13.5px] font-semibold text-app-primary">
                                    Quality checks
                                </span>
                                <span className="font-mono text-[11.5px] font-semibold text-teal-ink [[data-theme=midnight-pro]_&]:text-teal tabular-nums">
                                    {qualityReport.checks_passed} / {qualityReport.checks_total} passed
                                </span>
                            </div>
                            <p className="font-body text-[11.5px] text-app-secondary">
                                Real automated checks across headings, images, empty sections, and CTA anchors.
                            </p>
                        </div>

                        <ul className="space-y-2">
                            {qualityReport.checks.map((chk) => (
                                <li
                                    key={chk.id}
                                    className={`rounded-lg border p-3 space-y-1.5 ${
                                        chk.passed
                                            ? 'border-app-success/25 bg-app-success-bg/35'
                                            : 'border-app-warning/35 bg-app-warning-bg/50'
                                    }`}
                                >
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`material-symbols-outlined text-[16px] ${
                                                chk.passed ? 'text-app-success' : 'text-app-warning'
                                            }`}
                                            aria-hidden="true"
                                        >
                                            {chk.passed ? 'check_circle' : 'warning'}
                                        </span>
                                        <span className="font-label text-[12.5px] font-semibold text-app-primary">
                                            {chk.label}
                                        </span>
                                    </div>
                                    <p className="font-body text-[11.5px] text-app-secondary">{chk.detail}</p>
                                    {!chk.passed && chk.id === 'no_duplicate_images' && (
                                        <button
                                            type="button"
                                            onClick={onFixDuplicates}
                                            className="px-2.5 py-1 rounded bg-app-surface border border-app-border font-label text-[11px] font-semibold text-app-primary hover:border-teal"
                                        >
                                            Deduplicate gallery photos
                                        </button>
                                    )}
                                    {!chk.passed && chk.id === 'no_empty_sections' && (
                                        <button
                                            type="button"
                                            onClick={onHideEmptySections}
                                            className="px-2.5 py-1 rounded bg-app-surface border border-app-border font-label text-[11px] font-semibold text-app-primary hover:border-teal"
                                        >
                                            Hide empty sections
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* 5. TARGETED AI ASSISTANT */}
                {activeTab === 'ai' && (
                    <div className="space-y-4">
                        <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="font-title text-[14px] font-semibold text-app-primary">
                                    AI Editing Assistant
                                </h3>
                                <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-app-elevated border border-app-border text-app-secondary">
                                    {aiConfigured ? 'Gemini active' : 'Grounded polish'}
                                </span>
                            </div>
                            <p className="font-body text-[12px] text-app-secondary">
                                Updates <strong>{selectedSection}</strong> only — preserves verified facts and other sections.
                            </p>
                        </div>

                        <form onSubmit={handleSubmitAi} className="space-y-2.5">
                            <textarea
                                rows={3}
                                value={aiInput}
                                onChange={(e) => setAiInput(e.target.value)}
                                placeholder={`Ask to refine "${selectedSection}" (e.g. Make this hero more premium)…`}
                                className="w-full rounded-lg border border-app-border bg-app-surface px-3 py-2 font-body text-[12.5px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                            />
                            <button
                                type="submit"
                                disabled={aiBusy || !aiInput.trim()}
                                className="w-full min-h-[38px] rounded-md bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[12.5px] font-semibold hover:bg-app-accent-hover disabled:opacity-50"
                            >
                                {aiBusy ? 'Applying edit…' : `Apply to ${selectedSection}`}
                            </button>
                        </form>

                        {aiSuggestion && (
                            <div className="rounded-lg border border-teal/35 bg-teal-tint/60 p-3 space-y-2">
                                <p className="font-body text-[12px] text-teal-ink font-medium">{aiSuggestion}</p>
                                {canRevertAi && (
                                    <button
                                        type="button"
                                        onClick={onRevertAi}
                                        className="px-2.5 py-1 rounded border border-teal/40 bg-app-surface font-label text-[11px] font-semibold text-app-primary hover:bg-app-elevated"
                                    >
                                        Revert AI change
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="space-y-1.5 pt-2 border-t border-app-border">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-app-muted">
                                Quick instructions
                            </p>
                            <div className="space-y-1.5">
                                {AI_PRESET_PROMPTS.map((preset) => (
                                    <button
                                        key={preset.label}
                                        type="button"
                                        disabled={aiBusy}
                                        onClick={() => onRunAiCommand(preset.prompt, preset.element)}
                                        className="w-full text-left rounded-md border border-app-border bg-app-surface px-3 py-2 font-label text-[12px] text-app-primary hover:border-teal hover:bg-teal-tint/30 transition-colors disabled:opacity-50"
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </aside>
    );
}
