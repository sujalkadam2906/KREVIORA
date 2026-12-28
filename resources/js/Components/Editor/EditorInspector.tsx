import React from 'react';
import {
    FaqItem,
    ImageAsset,
    OfferingItem,
    SectionStyleConfig,
} from './types';

interface EditorInspectorProps {
    selectedSection: string;
    sectionStyle: SectionStyleConfig;
    onStyleChange: (patch: Partial<SectionStyleConfig>) => void;
    onOpenAiAssistant: () => void;
    onOpenImagePicker: (target: { type: 'hero' } | { type: 'offering'; index: number } | { type: 'gallery' }) => void;
    // Hero
    headline: string;
    subheadline: string;
    heroBadge: string;
    heroImage: string | null;
    heroImagePos: 'center' | 'top' | 'bottom';
    heroImageFit: 'cover' | 'contain';
    cta: string;
    ctaTarget: string;
    onHeroChange: (patch: Partial<{
        headline: string;
        subheadline: string;
        heroBadge: string;
        heroImage: string | null;
        heroImagePos: 'center' | 'top' | 'bottom';
        heroImageFit: 'cover' | 'contain';
        cta: string;
        ctaTarget: string;
    }>) => void;
    // Story
    storyTitle: string;
    storyBody: string;
    onStoryChange: (patch: Partial<{ storyTitle: string; storyBody: string }>) => void;
    // Offerings
    offerings: OfferingItem[];
    onOfferingsChange: (next: OfferingItem[]) => void;
    // Gallery
    gallery: ImageAsset[];
    onGalleryChange: (next: ImageAsset[]) => void;
    // Contact & Hours
    phone: string;
    address: string;
    operatingHours: string;
    onContactChange: (patch: Partial<{ phone: string; address: string; operatingHours: string }>) => void;
    // FAQs
    faqs: FaqItem[];
    onFaqsChange: (next: FaqItem[]) => void;
}

export default function EditorInspector({
    selectedSection,
    sectionStyle,
    onStyleChange,
    onOpenAiAssistant,
    onOpenImagePicker,
    headline,
    subheadline,
    heroBadge,
    heroImage,
    heroImagePos,
    heroImageFit,
    cta,
    ctaTarget,
    onHeroChange,
    storyTitle,
    storyBody,
    onStoryChange,
    offerings,
    onOfferingsChange,
    gallery,
    onGalleryChange,
    phone,
    address,
    operatingHours,
    onContactChange,
    faqs,
    onFaqsChange,
}: EditorInspectorProps) {
    const isOfferingsSection = [
        'Services',
        'Offerings',
        'Accommodations',
        'Menu & Specialties',
        'Our Services',
        'Featured Products',
    ].includes(selectedSection);

    return (
        <aside className="w-full lg:w-[320px] shrink-0 bg-app-surface border-t lg:border-t-0 lg:border-l border-app-border flex flex-col min-h-0">
            {/* Inspector Header */}
            <div className="px-4 py-3.5 border-b border-app-border flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-teal-ink [[data-theme=midnight-pro]_&]:text-teal">
                        Section inspector
                    </p>
                    <h2 className="font-title text-[15px] font-semibold text-app-primary truncate">
                        {selectedSection}
                    </h2>
                </div>
                <button
                    type="button"
                    onClick={onOpenAiAssistant}
                    className="inline-flex items-center gap-1 rounded-md border border-teal/35 bg-teal-tint px-2.5 py-1 font-label text-[11.5px] font-semibold text-teal-ink hover:bg-teal/20 shrink-0"
                >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">auto_awesome</span>
                    AI polish
                </button>
            </div>

            {/* Contextual Controls */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
                {selectedSection === 'Hero' && (
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="ed-hero-badge" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                Top eyebrow badge
                            </label>
                            <input
                                id="ed-hero-badge"
                                type="text"
                                value={heroBadge}
                                onChange={(e) => onHeroChange({ heroBadge: e.target.value })}
                                className="w-full min-h-[38px] rounded-md border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary focus:border-teal focus:outline-none"
                            />
                        </div>

                        <div>
                            <label htmlFor="ed-hero-heading" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                Headline
                            </label>
                            <input
                                id="ed-hero-heading"
                                type="text"
                                value={headline}
                                onChange={(e) => onHeroChange({ headline: e.target.value })}
                                className="w-full min-h-[38px] rounded-md border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary focus:border-teal focus:outline-none"
                            />
                        </div>

                        <div>
                            <label htmlFor="ed-hero-sub" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                Supporting copy
                            </label>
                            <textarea
                                id="ed-hero-sub"
                                rows={3}
                                value={subheadline}
                                onChange={(e) => onHeroChange({ subheadline: e.target.value })}
                                className="w-full rounded-md border border-app-border bg-app-surface px-3 py-2 font-body text-[13px] text-app-primary focus:border-teal focus:outline-none"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <label htmlFor="ed-hero-cta" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                    Button label
                                </label>
                                <input
                                    id="ed-hero-cta"
                                    type="text"
                                    value={cta}
                                    onChange={(e) => onHeroChange({ cta: e.target.value })}
                                    className="w-full min-h-[36px] rounded-md border border-app-border bg-app-surface px-2.5 font-body text-[12.5px] text-app-primary focus:border-teal focus:outline-none"
                                />
                            </div>
                            <div>
                                <label htmlFor="ed-hero-target" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                    Destination
                                </label>
                                <select
                                    id="ed-hero-target"
                                    value={ctaTarget}
                                    onChange={(e) => onHeroChange({ ctaTarget: e.target.value })}
                                    className="w-full min-h-[36px] rounded-md border border-app-border bg-app-surface px-2 font-body text-[12.5px] text-app-primary focus:border-teal focus:outline-none"
                                >
                                    <option value="#contact">Contact</option>
                                    <option value="#offerings">Offerings</option>
                                    <option value="#products">Products</option>
                                    <option value="#story">Story</option>
                                    <option value="#gallery">Gallery</option>
                                </select>
                            </div>
                        </div>

                        {/* Hero Image Control */}
                        <div className="rounded-lg border border-app-border bg-app-elevated/50 p-3 space-y-2.5">
                            <div className="flex items-center justify-between">
                                <span className="font-label text-[12px] font-semibold text-app-primary">Hero photo</span>
                                <div className="flex items-center gap-2">
                                    {heroImage && (
                                        <button
                                            type="button"
                                            onClick={() => onHeroChange({ heroImage: null })}
                                            className="font-label text-[11px] text-app-secondary hover:text-error"
                                        >
                                            Remove
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => onOpenImagePicker({ type: 'hero' })}
                                        className="px-2.5 py-1 rounded border border-app-border bg-app-surface font-label text-[11.5px] font-medium text-app-primary hover:border-teal"
                                    >
                                        {heroImage ? 'Replace' : 'Choose'}
                                    </button>
                                </div>
                            </div>
                            {heroImage && (
                                <>
                                    <img
                                        src={heroImage}
                                        alt="Hero preview"
                                        className="w-full h-24 rounded object-cover border border-app-border"
                                    />
                                    <div className="grid grid-cols-2 gap-2">
                                        <select
                                            value={heroImagePos}
                                            onChange={(e) => onHeroChange({ heroImagePos: e.target.value as any })}
                                            aria-label="Image focus position"
                                            className="rounded border border-app-border bg-app-surface px-2 py-1 font-body text-[11.5px] text-app-primary"
                                        >
                                            <option value="center">Focus: Center</option>
                                            <option value="top">Focus: Top</option>
                                            <option value="bottom">Focus: Bottom</option>
                                        </select>
                                        <select
                                            value={heroImageFit}
                                            onChange={(e) => onHeroChange({ heroImageFit: e.target.value as any })}
                                            aria-label="Image fit mode"
                                            className="rounded border border-app-border bg-app-surface px-2 py-1 font-body text-[11.5px] text-app-primary"
                                        >
                                            <option value="cover">Crop: Cover</option>
                                            <option value="contain">Crop: Fit full</option>
                                        </select>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {selectedSection === 'Story' && (
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="ed-story-title" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                Section heading
                            </label>
                            <input
                                id="ed-story-title"
                                type="text"
                                value={storyTitle}
                                onChange={(e) => onStoryChange({ storyTitle: e.target.value })}
                                className="w-full min-h-[38px] rounded-md border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary focus:border-teal focus:outline-none"
                            />
                        </div>
                        <div>
                            <label htmlFor="ed-story-body" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                Story copy
                            </label>
                            <textarea
                                id="ed-story-body"
                                rows={6}
                                value={storyBody}
                                onChange={(e) => onStoryChange({ storyBody: e.target.value })}
                                className="w-full rounded-md border border-app-border bg-app-surface px-3 py-2 font-body text-[13px] text-app-primary focus:border-teal focus:outline-none"
                            />
                        </div>
                    </div>
                )}

                {isOfferingsSection && (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="font-label text-[12px] font-semibold text-app-primary">
                                Items ({offerings.length})
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    onOfferingsChange([
                                        ...offerings,
                                        { title: 'New offering', desc: '', badge: '', image: null },
                                    ])
                                }
                                className="font-label text-[11.5px] font-semibold text-teal-ink [[data-theme=midnight-pro]_&]:text-teal hover:underline"
                            >
                                + Add item
                            </button>
                        </div>

                        {offerings.map((item, idx) => (
                            <div key={idx} className="rounded-lg border border-app-border bg-app-elevated/50 p-3 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-[10px] text-app-muted">#{idx + 1}</span>
                                    <button
                                        type="button"
                                        onClick={() => onOfferingsChange(offerings.filter((_, i) => i !== idx))}
                                        className="font-label text-[11px] text-app-secondary hover:text-error"
                                    >
                                        Remove
                                    </button>
                                </div>
                                <input
                                    type="text"
                                    value={item.title}
                                    onChange={(e) => {
                                        const next = [...offerings];
                                        next[idx] = { ...next[idx], title: e.target.value };
                                        onOfferingsChange(next);
                                    }}
                                    placeholder="Item title"
                                    className="w-full min-h-[34px] rounded border border-app-border bg-app-surface px-2.5 font-body text-[12.5px] text-app-primary"
                                />
                                <textarea
                                    rows={2}
                                    value={item.desc}
                                    onChange={(e) => {
                                        const next = [...offerings];
                                        next[idx] = { ...next[idx], desc: e.target.value };
                                        onOfferingsChange(next);
                                    }}
                                    placeholder="Short description"
                                    className="w-full rounded border border-app-border bg-app-surface px-2.5 py-1.5 font-body text-[12px] text-app-primary"
                                />
                                <div className="flex items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={() => onOpenImagePicker({ type: 'offering', index: idx })}
                                        className="px-2.5 py-1 rounded border border-app-border bg-app-surface font-label text-[11px] font-medium text-app-primary hover:border-teal"
                                    >
                                        {item.image ? 'Replace photo' : 'Attach photo'}
                                    </button>
                                    {item.image && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const next = [...offerings];
                                                next[idx] = { ...next[idx], image: null };
                                                onOfferingsChange(next);
                                            }}
                                            className="font-label text-[11px] text-app-muted hover:text-error"
                                        >
                                            Clear photo
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {selectedSection === 'Gallery' && (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="font-label text-[12px] font-semibold text-app-primary">
                                Gallery items ({gallery.length})
                            </span>
                            <button
                                type="button"
                                onClick={() => onOpenImagePicker({ type: 'gallery' })}
                                className="font-label text-[11.5px] font-semibold text-teal-ink [[data-theme=midnight-pro]_&]:text-teal hover:underline"
                            >
                                + Add photo
                            </button>
                        </div>
                        {gallery.length === 0 ? (
                            <p className="font-body text-[12px] text-app-secondary">
                                No gallery images yet. Use the Media tab or Add photo above.
                            </p>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">
                                {gallery.map((g, idx) => (
                                    <div key={g.id ?? idx} className="relative rounded-md border border-app-border overflow-hidden bg-app-surface">
                                        <img src={g.url} alt={g.title || g.file_name} className="w-full h-20 object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => onGalleryChange(gallery.filter((_, i) => i !== idx))}
                                            aria-label={`Remove ${g.file_name}`}
                                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-deep-navy/80 text-white text-[11px] flex items-center justify-center hover:bg-error"
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {(selectedSection === 'Contact' || selectedSection === 'Location & Transit' || selectedSection === 'Policies') && (
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="ed-phone" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                Phone number
                            </label>
                            <input
                                id="ed-phone"
                                type="text"
                                value={phone}
                                onChange={(e) => onContactChange({ phone: e.target.value })}
                                placeholder="Confirmed business phone"
                                className="w-full min-h-[38px] rounded-md border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary"
                            />
                        </div>
                        <div>
                            <label htmlFor="ed-address" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                Address
                            </label>
                            <input
                                id="ed-address"
                                type="text"
                                value={address}
                                onChange={(e) => onContactChange({ address: e.target.value })}
                                placeholder="Verified street address"
                                className="w-full min-h-[38px] rounded-md border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary"
                            />
                        </div>
                        <div>
                            <label htmlFor="ed-hours" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                Operating hours
                            </label>
                            <input
                                id="ed-hours"
                                type="text"
                                value={operatingHours}
                                onChange={(e) => onContactChange({ operatingHours: e.target.value })}
                                placeholder="e.g. Mon–Sat: 9:00 AM – 6:00 PM"
                                className="w-full min-h-[38px] rounded-md border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary"
                            />
                        </div>
                    </div>
                )}

                {selectedSection === 'FAQs' && (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="font-label text-[12px] font-semibold text-app-primary">
                                Questions ({faqs.length})
                            </span>
                            <button
                                type="button"
                                onClick={() => onFaqsChange([...faqs, { q: 'Question?', a: '' }])}
                                className="font-label text-[11.5px] font-semibold text-teal-ink [[data-theme=midnight-pro]_&]:text-teal hover:underline"
                            >
                                + Add FAQ
                            </button>
                        </div>
                        {faqs.map((f, idx) => (
                            <div key={idx} className="rounded-lg border border-app-border bg-app-elevated/50 p-3 space-y-2">
                                <input
                                    type="text"
                                    value={f.q}
                                    onChange={(e) => {
                                        const next = [...faqs];
                                        next[idx] = { ...next[idx], q: e.target.value };
                                        onFaqsChange(next);
                                    }}
                                    className="w-full min-h-[34px] rounded border border-app-border bg-app-surface px-2.5 font-body text-[12.5px] font-medium text-app-primary"
                                />
                                <textarea
                                    rows={2}
                                    value={f.a}
                                    onChange={(e) => {
                                        const next = [...faqs];
                                        next[idx] = { ...next[idx], a: e.target.value };
                                        onFaqsChange(next);
                                    }}
                                    className="w-full rounded border border-app-border bg-app-surface px-2.5 py-1.5 font-body text-[12px] text-app-primary"
                                />
                                <button
                                    type="button"
                                    onClick={() => onFaqsChange(faqs.filter((_, i) => i !== idx))}
                                    className="font-label text-[11px] text-app-muted hover:text-error"
                                >
                                    Remove FAQ
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* Shared Contextual Appearance Controls */}
                <div className="border-t border-app-border pt-4 space-y-3">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-app-muted">
                        Section appearance
                    </p>

                    <div>
                        <label className="block font-label text-[11.5px] font-medium text-app-secondary mb-1">
                            Background tone
                        </label>
                        <div className="grid grid-cols-4 gap-1">
                            {(['default', 'canvas', 'surface', 'alt'] as const).map((bg) => (
                                <button
                                    key={bg}
                                    type="button"
                                    onClick={() => onStyleChange({ background: bg })}
                                    className={`py-1 rounded border font-label text-[11px] capitalize ${
                                        (sectionStyle.background || 'default') === bg
                                            ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy border-app-accent font-semibold'
                                            : 'bg-app-surface border-app-border text-app-secondary'
                                    }`}
                                >
                                    {bg}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block font-label text-[11.5px] font-medium text-app-secondary mb-1">
                            Section spacing
                        </label>
                        <div className="grid grid-cols-3 gap-1">
                            {(['compact', 'normal', 'spacious'] as const).map((sp) => (
                                <button
                                    key={sp}
                                    type="button"
                                    onClick={() => onStyleChange({ spacing: sp })}
                                    className={`py-1 rounded border font-label text-[11px] capitalize ${
                                        (sectionStyle.spacing || 'normal') === sp
                                            ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy border-app-accent font-semibold'
                                            : 'bg-app-surface border-app-border text-app-secondary'
                                    }`}
                                >
                                    {sp}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </aside>
    );
}
