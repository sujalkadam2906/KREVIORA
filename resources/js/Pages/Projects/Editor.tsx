import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import PublicSiteView, {
    SectionStyleConfig,
    SitePageConfig,
} from '@/Components/PublicSiteView';
import EditorTopBar from '@/Components/Editor/EditorTopBar';
import EditorSidebar from '@/Components/Editor/EditorSidebar';
import EditorInspector from '@/Components/Editor/EditorInspector';
import IntelligenceLoader from '@/Components/Intelligence/IntelligenceLoader';
import {
    AmenityItem,
    AssetInventorySummary,
    EditorSnapshot,
    EditorToolTab,
    FaqItem,
    ImageAsset,
    OfferingItem,
    QualityReport,
    ViewportDevice,
} from '@/Components/Editor/types';
import {
    DesignBlueprint,
    normalizeBlueprint,
    normalizeThemeId,
    PrimaryWebsiteThemeId,
    WebsiteThemeId,
} from '@/types/theme';

interface Project {
    id: number;
    name: string;
    city: string;
    category: string;
    address: string | null;
    phone: string | null;
    description: string | null;
    slug: string;
    theme_settings: {
        theme?: WebsiteThemeId | string;
        color?: string;
        font?: string;
        spacing?: number;
        user_customized?: boolean;
    } | null;
    sections_data: Record<string, any> | null;
}

interface EditorProps {
    project: Project;
    pages?: SitePageConfig[];
    image_assets?: ImageAsset[];
    assetInventory?: AssetInventorySummary;
    qualityReport?: QualityReport;
    factsCount?: number;
    aiConfigured?: boolean;
}

function detectCategoryKey(cat?: string): string {
    const c = (cat || '').toLowerCase();
    if (/(hotel|motel|resort|lodge|lodging|inn|stay|guest\s*house|accommodation|suite)/.test(c)) return 'lodging';
    if (/(restaurant|cafe|coffee|bar|bistro|dining|bakery|bake|pizzeria|food|grill|eatery|patisserie)/.test(c)) return 'dining';
    if (/(manufactur|industrial|factory|machin|cnc|steel|fabricat|engineer)/.test(c)) return 'manufacturing';
    if (/(store|shop|boutique|retail|jewel|florist|market|fashion)/.test(c)) return 'retail';
    return 'service';
}

const DEFAULT_QUALITY: QualityReport = {
    status: 'ready',
    checks_passed: 5,
    checks_total: 5,
    checks: [],
    duplicate_image_urls: [],
    empty_sections: [],
};

export default function Editor({
    project,
    pages: initialPropPages,
    image_assets = [],
    assetInventory,
    qualityReport: initialQuality = DEFAULT_QUALITY,
    aiConfigured = false,
}: EditorProps) {
    const categoryKey = project.sections_data?.category_key || detectCategoryKey(project.category);

    // Sections & Persistent Pages state
    const defaultHomeSections = project.sections_data?.sections || ['Hero', 'Story', 'Services', 'Gallery', 'Contact'];
    const seededPages: SitePageConfig[] =
        initialPropPages && initialPropPages.length > 0
            ? initialPropPages
            : project.sections_data?.pages && Array.isArray(project.sections_data.pages) && project.sections_data.pages.length > 0
              ? project.sections_data.pages
              : [
                    {
                        id: 'home',
                        title: 'Home',
                        slug: 'home',
                        page_type: 'home',
                        sections: defaultHomeSections,
                        show_in_nav: true,
                        is_published: true,
                        robots_index: true,
                    },
                ];

    const [pages, setPages] = useState<SitePageConfig[]>(seededPages);
    const [activePageId, setActivePageId] = useState<string>(seededPages[0]?.id || 'home');
    const [sections, setSections] = useState<string[]>(
        seededPages[0]?.sections && seededPages[0].sections.length > 0 ? seededPages[0].sections : defaultHomeSections
    );
    const [hiddenSections, setHiddenSections] = useState<string[]>(
        project.sections_data?.hidden || []
    );
    const [selectedSection, setSelectedSection] = useState<string>(
        (seededPages[0]?.sections && seededPages[0].sections[0]) || defaultHomeSections[0] || 'Hero'
    );
    const [sectionStyles, setSectionStyles] = useState<Record<string, SectionStyleConfig>>(
        project.sections_data?.section_styles || {}
    );

    // Brand & Blueprint state
    const [activeTheme, setActiveTheme] = useState<WebsiteThemeId>(
        normalizeThemeId(project.theme_settings?.theme)
    );
    const [blueprint, setBlueprint] = useState<DesignBlueprint>(() =>
        normalizeBlueprint(project.sections_data?.blueprint)
    );

    // Editable Content state
    const [headline, setHeadline] = useState(
        project.sections_data?.hero?.heading || project.sections_data?.headline || project.name
    );
    const [subheadline, setSubheadline] = useState(
        project.sections_data?.hero?.subheading ||
            project.sections_data?.subheadline ||
            project.description ||
            ''
    );
    const [heroBadge, setHeroBadge] = useState(
        project.sections_data?.hero?.hero_badge ||
            project.sections_data?.hero_badge ||
            [project.category, project.city].filter(Boolean).join(' · ')
    );
    const initialHeroImage =
        project.sections_data?.hero?.image !== undefined
            ? project.sections_data.hero.image
            : project.sections_data?.hero_image !== undefined
              ? project.sections_data.hero_image
              : image_assets[0]?.url ?? null;

    const [heroImage, setHeroImage] = useState<string | null>(initialHeroImage);
    const [heroImagePos, setHeroImagePos] = useState<'center' | 'top' | 'bottom'>(
        project.sections_data?.hero_image_position || 'center'
    );
    const [heroImageFit, setHeroImageFit] = useState<'cover' | 'contain'>(
        project.sections_data?.hero_image_fit || 'cover'
    );
    const [cta, setCta] = useState(
        project.sections_data?.hero?.cta_primary ||
            project.sections_data?.cta ||
            blueprint.cta_strategy.primary_label ||
            'Contact Us'
    );
    const [storyTitle, setStoryTitle] = useState(
        project.sections_data?.about?.heading ||
            project.sections_data?.story_title ||
            `About ${project.name}`
    );
    const [storyBody, setStoryBody] = useState(
        project.sections_data?.about?.story_body ||
            project.sections_data?.story_body ||
            project.description ||
            ''
    );
    const [offerings, setOfferings] = useState<OfferingItem[]>(
        (project.sections_data?.offerings || project.sections_data?.services || []) as OfferingItem[]
    );
    const [productShowcase, setProductShowcase] = useState<any>(
        project.sections_data?.product_showcase || null
    );
    const [amenities, setAmenities] = useState<AmenityItem[]>(
        (project.sections_data?.amenities || []) as AmenityItem[]
    );
    const [gallery, setGallery] = useState<ImageAsset[]>(
        project.sections_data?.gallery ?? image_assets
    );
    const [policies, setPolicies] = useState(
        project.sections_data?.policies || { check_in: '', check_out: '', cancellation: '' }
    );
    const [faqs, setFaqs] = useState<FaqItem[]>(project.sections_data?.faqs || []);
    const [locationTransit, setLocationTransit] = useState(
        project.sections_data?.location_transit || {
            address: project.sections_data?.address || project.address || '',
            city: project.city,
            transit_note: '',
        }
    );
    const [operatingHours, setOperatingHours] = useState(project.sections_data?.operating_hours || '');
    const [address, setAddress] = useState(project.sections_data?.address || project.address || '');
    const [phone, setPhone] = useState(project.sections_data?.phone || project.phone || '');

    // UI & Editor Chrome state
    const [activeToolTab, setActiveToolTab] = useState<EditorToolTab>('sections');
    const [device, setDevice] = useState<ViewportDevice>('Desktop');
    const [previewMode, setPreviewMode] = useState(false);
    const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
    const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
    const [qualityReport, setQualityReport] = useState<QualityReport>(initialQuality);
    const [saveStatus, setSaveStatus] = useState('All changes saved');
    const [saveError, setSaveError] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [pickingImageFor, setPickingImageFor] = useState<
        { type: 'hero' } | { type: 'offering'; index: number } | { type: 'gallery' } | null
    >(null);
    const [aiBusy, setAiBusy] = useState(false);
    const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
    const [showRegenerateModal, setShowRegenerateModal] = useState(false);
    const [regenError, setRegenError] = useState<string | undefined>(undefined);
    const [regenBusy, setRegenBusy] = useState(false);

    // LocalStorage crash-recovery banner
    const recoveryKey = `kreviora_editor_draft_${project.id}`;
    const [recoveryAvailable, setRecoveryAvailable] = useState(false);

    // Undo / Redo Stacks
    const makeSnapshot = useCallback((): EditorSnapshot => ({
        sections: [...sections],
        hiddenSections: [...hiddenSections],
        pages: JSON.parse(JSON.stringify(pages)),
        sectionStyles: JSON.parse(JSON.stringify(sectionStyles)),
        blueprint: JSON.parse(JSON.stringify(blueprint)),
        activeTheme,
        headline,
        subheadline,
        heroBadge,
        heroImage,
        heroImagePos,
        heroImageFit,
        cta,
        storyTitle,
        storyBody,
        offerings: JSON.parse(JSON.stringify(offerings)),
        amenities: JSON.parse(JSON.stringify(amenities)),
        gallery: JSON.parse(JSON.stringify(gallery)),
        policies: JSON.parse(JSON.stringify(policies)),
        faqs: JSON.parse(JSON.stringify(faqs)),
        locationTransit: JSON.parse(JSON.stringify(locationTransit)),
        operatingHours,
        address,
        phone,
        productShowcase: productShowcase ? JSON.parse(JSON.stringify(productShowcase)) : null,
    }), [
        sections, hiddenSections, pages, sectionStyles, blueprint, activeTheme,
        headline, subheadline, heroBadge, heroImage, heroImagePos, heroImageFit,
        cta, storyTitle, storyBody, offerings, amenities, gallery, policies, faqs,
        locationTransit, operatingHours, address, phone, productShowcase,
    ]);

    const [undoStack, setUndoStack] = useState<EditorSnapshot[]>([]);
    const [redoStack, setRedoStack] = useState<EditorSnapshot[]>([]);
    const lastEditWasAiRef = useRef(false);

    const pushUndo = useCallback(() => {
        setUndoStack((prev) => [...prev.slice(-24), makeSnapshot()]);
        setRedoStack([]);
    }, [makeSnapshot]);

    const applySnapshot = (snap: EditorSnapshot) => {
        setSections(snap.sections);
        setHiddenSections(snap.hiddenSections);
        setPages(snap.pages);
        setSectionStyles(snap.sectionStyles);
        setBlueprint(snap.blueprint);
        setActiveTheme(snap.activeTheme);
        setHeadline(snap.headline);
        setSubheadline(snap.subheadline);
        setHeroBadge(snap.heroBadge);
        setHeroImage(snap.heroImage);
        setHeroImagePos(snap.heroImagePos);
        setHeroImageFit(snap.heroImageFit);
        setCta(snap.cta);
        setStoryTitle(snap.storyTitle);
        setStoryBody(snap.storyBody);
        setOfferings(snap.offerings);
        setAmenities(snap.amenities);
        setGallery(snap.gallery);
        setPolicies(snap.policies);
        setFaqs(snap.faqs);
        setLocationTransit(snap.locationTransit);
        setOperatingHours(snap.operatingHours);
        setAddress(snap.address);
        setPhone(snap.phone);
        setProductShowcase(snap.productShowcase);
    };

    const markDirty = useCallback(() => {
        setIsDirty(true);
        setSaveError(false);
        setSaveStatus('Unsaved changes');
    }, []);

    const handleUndo = useCallback(() => {
        if (undoStack.length === 0) return;
        const prev = undoStack[undoStack.length - 1];
        setRedoStack((r) => [...r, makeSnapshot()]);
        setUndoStack((u) => u.slice(0, -1));
        lastEditWasAiRef.current = false;
        setAiSuggestion(null);
        applySnapshot(prev);
        markDirty();
    }, [undoStack, makeSnapshot, markDirty]);

    const handleRedo = useCallback(() => {
        if (redoStack.length === 0) return;
        const next = redoStack[redoStack.length - 1];
        setUndoStack((u) => [...u, makeSnapshot()]);
        setRedoStack((r) => r.slice(0, -1));
        applySnapshot(next);
        markDirty();
    }, [redoStack, makeSnapshot, markDirty]);

    // Check recovery snapshot on mount
    useEffect(() => {
        try {
            const raw = localStorage.getItem(recoveryKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.snapshot && parsed?.savedAt) {
                    setRecoveryAvailable(true);
                }
            }
        } catch {
            // ignore storage errors
        }
    }, [recoveryKey]);

    // Keyboard shortcuts: Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z or Ctrl+Y redo
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const isMeta = e.ctrlKey || e.metaKey;
            if (!isMeta) return;
            const target = e.target as HTMLElement | null;
            const isTextField =
                target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
            if (isTextField) return;

            if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
                e.preventDefault();
                handleUndo();
            } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
                e.preventDefault();
                handleRedo();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [handleUndo, handleRedo]);

    // Build full persistence payload
    const buildSavePayload = useCallback(() => {
        const existing = project.sections_data || {};
        const syncedPages = pages.map((p) => (p.id === activePageId ? { ...p, sections } : p));
        const homePageSections = syncedPages.find((p) => p.slug === 'home' || p.id === 'home')?.sections || sections;
        return {
            sections_data: {
                ...existing,
                blueprint: {
                    ...blueprint,
                    recommended_theme: (normalizeThemeId(activeTheme) as PrimaryWebsiteThemeId),
                    section_order: homePageSections,
                },
                pages: syncedPages,
                section_styles: sectionStyles,
                sections: homePageSections,
                hidden: hiddenSections,
                headline,
                subheadline,
                hero_badge: heroBadge,
                hero_image: heroImage,
                hero_image_position: heroImagePos,
                hero_image_fit: heroImageFit,
                cta,
                hero: {
                    ...(existing.hero || {}),
                    heading: headline,
                    subheading: subheadline,
                    description: subheadline,
                    hero_badge: heroBadge,
                    cta_primary: cta,
                    image: heroImage,
                },
                story_title: storyTitle,
                story_body: storyBody,
                about: {
                    ...(existing.about || {}),
                    heading: storyTitle,
                    story_body: storyBody,
                },
                offerings,
                services: offerings,
                product_showcase: productShowcase,
                amenities,
                gallery,
                policies,
                faqs,
                location_transit: locationTransit,
                operating_hours: operatingHours,
                address,
                phone,
                contact: {
                    ...(existing.contact || {}),
                    name: project.name,
                    phone: phone || null,
                    address: address || null,
                    city: project.city,
                    hours: operatingHours || null,
                },
                category_key: categoryKey,
            },
            theme_settings: {
                ...(project.theme_settings || {}),
                theme: activeTheme,
                user_customized: true,
            },
            theme: activeTheme,
        };
    }, [
        project, blueprint, pages, sectionStyles, sections, hiddenSections,
        headline, subheadline, heroBadge, heroImage, heroImagePos, heroImageFit,
        cta, storyTitle, storyBody, offerings, productShowcase, amenities,
        gallery, policies, faqs, locationTransit, operatingHours, address, phone,
        activeTheme, categoryKey, activePageId,
    ]);

    // Race-safe debounced autosave (1.8s) + local recovery cache
    const saveSeqRef = useRef(0);
    const persistToServer = useCallback(async () => {
        const seq = ++saveSeqRef.current;
        setIsSaving(true);
        setSaveError(false);
        setSaveStatus('Saving…');

        try {
            const payload = buildSavePayload();
            const res = await axios.patch(route('projects.update-sections', project.id), payload, {
                headers: { Accept: 'application/json' },
            });
            if (seq === saveSeqRef.current) {
                setIsSaving(false);
                setIsDirty(false);
                setSaveError(false);
                setSaveStatus(`Saved · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
                if (res.data?.qualityReport) {
                    setQualityReport(res.data.qualityReport);
                }
                if (Array.isArray(res.data?.pages) && res.data.pages.length > 0) {
                    setPages(res.data.pages);
                }
                try {
                    localStorage.removeItem(recoveryKey);
                    setRecoveryAvailable(false);
                } catch {
                    // ignore
                }
            }
        } catch {
            if (seq === saveSeqRef.current) {
                setIsSaving(false);
                setSaveError(true);
                setSaveStatus('Save failed — retry');
            }
        }
    }, [buildSavePayload, project.id, recoveryKey]);

    useEffect(() => {
        if (!isDirty) return;
        try {
            localStorage.setItem(
                recoveryKey,
                JSON.stringify({ snapshot: makeSnapshot(), savedAt: Date.now() })
            );
        } catch {
            // ignore quota errors
        }
        const timer = setTimeout(() => {
            persistToServer();
        }, 1800);
        return () => clearTimeout(timer);
    }, [isDirty, makeSnapshot, persistToServer, recoveryKey]);

    useEffect(() => {
        const onBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isDirty || isSaving) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, [isDirty, isSaving]);

    // Track where every image URL is used (prevents duplicate photo reuse)
    const imageUsageMap = useMemo(() => {
        const usage: Record<string, string[]> = {};
        const add = (url: string | null | undefined, label: string) => {
            if (!url) return;
            if (!usage[url]) usage[url] = [];
            if (!usage[url].includes(label)) usage[url].push(label);
        };
        if (project.sections_data?.brand_identity?.logo_url) {
            add(project.sections_data.brand_identity.logo_url, 'Header Logo');
        }
        add(heroImage, 'Hero');
        offerings.forEach((o, i) => add(o.image, o.title || `Item ${i + 1}`));
        gallery.forEach((g) => add(g.url, 'Gallery'));
        return usage;
    }, [heroImage, offerings, gallery, project.sections_data]);

    // Live project object passed into controlled renderer
    const livePreviewProject = useMemo(() => {
        const payload = buildSavePayload();
        const navPages = pages
            .filter((p) => p.is_published !== false && p.show_in_nav !== false)
            .map((p) => ({
                id: p.id,
                title: p.title,
                slug: p.slug,
                url: p.slug === 'home' ? `/sites/${project.slug}` : `/sites/${project.slug}/${p.slug}`,
                sections: p.sections,
                is_current: p.id === activePageId,
            }));
        return {
            ...project,
            phone: phone || null,
            address: address || null,
            theme_settings: payload.theme_settings,
            sections_data: payload.sections_data,
            image_assets,
            nav_pages: navPages,
        };
    }, [project, phone, address, buildSavePayload, image_assets, pages, activePageId]);

    const currentPageObj = pages.find((p) => p.id === activePageId) || pages[0];

    // Handlers
    const handleSelectPage = (pageId: string) => {
        const target = pages.find((p) => p.id === pageId);
        if (!target) return;
        setPages((prev) => prev.map((p) => (p.id === activePageId ? { ...p, sections } : p)));
        setActivePageId(pageId);
        const nextSections = target.sections && target.sections.length > 0 ? target.sections : ['Story', 'Contact'];
        setSections(nextSections);
        setSelectedSection(nextSections[0] || 'Hero');
    };

    const updateActivePageSections = (next: string[]) => {
        setSections(next);
        setPages((prev) => prev.map((p) => (p.id === activePageId ? { ...p, sections: next } : p)));
    };

    const handleSelectSection = (sec: string) => {
        setSelectedSection(sec);
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            setMobileInspectorOpen(true);
        }
    };

    const handleMoveSection = (idx: number, dir: -1 | 1) => {
        const nextIdx = idx + dir;
        if (nextIdx < 0 || nextIdx >= sections.length) return;
        pushUndo();
        const next = [...sections];
        [next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
        updateActivePageSections(next);
        markDirty();
    };

    const handleUploadImage = (file: File) => {
        setIsUploading(true);
        const form = new FormData();
        form.append('image', file);
        router.post(route('projects.images.store', project.id), form, {
            preserveScroll: true,
            forceFormData: true,
            onFinish: () => setIsUploading(false),
        });
    };

    const handleRunAiCommand = async (prompt: string, targetElement?: string) => {
        setAiBusy(true);
        setAiSuggestion(null);
        pushUndo();

        try {
            const payload = buildSavePayload();
            const res = await axios.post(route('projects.regenerate-section', project.id), {
                section_name: selectedSection,
                prompt,
                target_element: targetElement || null,
                current_sections_data: payload.sections_data,
            });
            const nextData = res.data?.sections_data;
            if (nextData) {
                if (nextData.hero?.heading || nextData.headline) {
                    setHeadline(nextData.hero?.heading || nextData.headline);
                }
                if (nextData.hero?.subheading || nextData.subheadline) {
                    setSubheadline(nextData.hero?.subheading || nextData.subheadline);
                }
                if (nextData.hero?.hero_badge || nextData.hero_badge) {
                    setHeroBadge(nextData.hero?.hero_badge || nextData.hero_badge);
                }
                if (nextData.hero?.cta_primary || nextData.cta) {
                    setCta(nextData.hero?.cta_primary || nextData.cta);
                }
                if (nextData.about?.heading || nextData.story_title) {
                    setStoryTitle(nextData.about?.heading || nextData.story_title);
                }
                if (nextData.about?.story_body || nextData.story_body) {
                    setStoryBody(nextData.about?.story_body || nextData.story_body);
                }
                if (Array.isArray(nextData.offerings)) {
                    setOfferings(nextData.offerings);
                }
                if (nextData.blueprint) {
                    setBlueprint(normalizeBlueprint(nextData.blueprint));
                }
                if (res.data?.qualityReport) {
                    setQualityReport(res.data.qualityReport);
                }
                if (Array.isArray(res.data?.pages) && res.data.pages.length > 0) {
                    setPages(res.data.pages);
                }
                lastEditWasAiRef.current = true;
                setAiSuggestion(res.data?.suggestion || `Updated ${selectedSection}.`);
                setSaveStatus('Saved via AI');
                setIsDirty(false);
            }
        } catch {
            setAiSuggestion('AI assistant could not apply that edit right now. Previous content was preserved.');
        } finally {
            setAiBusy(false);
        }
    };

    const handleRegenerateFullSite = () => {
        setRegenError(undefined);
        setRegenBusy(true);
        router.post(
            route('projects.generate-site', project.id),
            {},
            {
                onError: () => {
                    setRegenBusy(false);
                    setRegenError('Regeneration failed cleanly — all your current edits remain safe.');
                },
                onFinish: () => {
                    setRegenBusy(false);
                    setShowRegenerateModal(false);
                },
            }
        );
    };

    const canvasMaxWidthClass =
        device === 'Mobile'
            ? 'w-[390px] max-w-full'
            : device === 'Tablet'
              ? 'w-[768px] max-w-full'
              : 'w-full';

    const sidebarProps = {
        activeTab: activeToolTab,
        onTabChange: setActiveToolTab,
        pages,
        activePageId,
        onSelectPage: handleSelectPage,
        onAddPage: (title: string) => {
            pushUndo();
            const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `page-${pages.length + 1}`;
            const uniqueSlug = pages.some((p) => p.slug === slug) ? `${slug}-${pages.length + 1}` : slug;
            const defaultSecs = ['Story', 'Contact'];
            const newPage: SitePageConfig = {
                id: uniqueSlug,
                title,
                slug: uniqueSlug,
                page_type: 'custom',
                sections: defaultSecs,
                show_in_nav: true,
                is_published: true,
                robots_index: true,
            };
            setPages((prev) => [
                ...prev.map((p) => (p.id === activePageId ? { ...p, sections } : p)),
                newPage,
            ]);
            setActivePageId(uniqueSlug);
            setSections(defaultSecs);
            setSelectedSection(defaultSecs[0]);
            markDirty();
        },
        onUpdatePage: (pageId: string, patch: Partial<SitePageConfig>) => {
            pushUndo();
            setPages((prev) =>
                prev.map((p) => (p.id === pageId ? { ...p, ...patch } : p))
            );
            markDirty();
        },
        onDeletePage: (pageId: string) => {
            if (pageId === 'home') return;
            pushUndo();
            const remaining = pages.filter((p) => p.id !== pageId);
            setPages(remaining);
            if (activePageId === pageId && remaining[0]) {
                setActivePageId(remaining[0].id);
                setSections(remaining[0].sections);
                setSelectedSection(remaining[0].sections[0] || 'Hero');
            }
            markDirty();
        },
        onMovePage: (pageId: string, dir: -1 | 1) => {
            const idx = pages.findIndex((p) => p.id === pageId);
            const nextIdx = idx + dir;
            if (idx <= 0 || nextIdx <= 0 || nextIdx >= pages.length) return;
            pushUndo();
            const next = [...pages];
            [next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
            setPages(next);
            markDirty();
        },
        sections,
        hiddenSections,
        selectedSection,
        onSelectSection: handleSelectSection,
        onMoveSection: handleMoveSection,
        onToggleSectionVisibility: (sec: string) => {
            pushUndo();
            setHiddenSections((prev) =>
                prev.includes(sec) ? prev.filter((s) => s !== sec) : [...prev, sec]
            );
            markDirty();
        },
        onAddSection: (sec: string) => {
            pushUndo();
            const next = [...sections, sec];
            updateActivePageSections(next);
            setHiddenSections((prev) => prev.filter((s) => s !== sec));
            setSelectedSection(sec);
            markDirty();
        },
        onRemoveSection: (sec: string) => {
            pushUndo();
            const next = sections.filter((s) => s !== sec);
            updateActivePageSections(next);
            if (selectedSection === sec) setSelectedSection(next[0] || 'Hero');
            markDirty();
        },
        assets: image_assets,
        assetInventory,
        imageUsageMap,
        isUploading,
        onUploadImage: handleUploadImage,
        onAssignAssetToHero: (url: string) => {
            pushUndo();
            setHeroImage(url);
            setSelectedSection('Hero');
            markDirty();
        },
        onAddAssetToGallery: (asset: ImageAsset) => {
            if (gallery.some((g) => g.url === asset.url)) return;
            pushUndo();
            setGallery((prev) => [...prev, asset]);
            setSelectedSection('Gallery');
            markDirty();
        },
        activeTheme,
        blueprint,
        onThemeChange: (id: any) => {
            pushUndo();
            setActiveTheme(id);
            setBlueprint((b) => ({ ...b, recommended_theme: id as any }));
            markDirty();
        },
        onBlueprintChange: (patch: any) => {
            pushUndo();
            setBlueprint((b) => ({ ...b, ...patch }));
            markDirty();
        },
        qualityReport,
        onFixDuplicates: () => {
            pushUndo();
            const usedPrimary = new Set<string>();
            if (heroImage) usedPrimary.add(heroImage);
            offerings.forEach((o) => {
                if (o.image) usedPrimary.add(o.image);
            });
            setGallery((prev) => prev.filter((g) => !usedPrimary.has(g.url)));
            markDirty();
        },
        onHideEmptySections: () => {
            pushUndo();
            setHiddenSections((prev) =>
                Array.from(new Set([...prev, ...qualityReport.empty_sections]))
            );
            markDirty();
        },
        aiConfigured,
        aiBusy,
        aiSuggestion,
        canRevertAi: lastEditWasAiRef.current && undoStack.length > 0,
        onRunAiCommand: handleRunAiCommand,
        onRevertAi: handleUndo,
    };

    return (
        <div className="h-screen flex flex-col bg-app-bg font-body text-app-primary antialiased overflow-hidden">
            <Head title={`Editor — ${project.name} — KREVIORA`} />

            {/* Top Bar */}
            <EditorTopBar
                projectId={project.id}
                projectName={project.name}
                saveStatus={saveStatus}
                saveError={saveError}
                isSaving={isSaving}
                isDirty={isDirty}
                canUndo={undoStack.length > 0}
                canRedo={redoStack.length > 0}
                device={device}
                previewMode={previewMode}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onDeviceChange={setDevice}
                onTogglePreview={() => setPreviewMode((p) => !p)}
                onSave={persistToServer}
                onRegenerate={() => {
                    setRegenError(undefined);
                    setShowRegenerateModal(true);
                }}
            />

            {/* Unsaved Local Recovery Banner */}
            {recoveryAvailable && (
                <div className="bg-teal-tint border-b border-teal/30 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <span className="font-body text-teal-ink font-medium">
                        Unsaved edits from an earlier session were found in this browser.
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                try {
                                    const raw = localStorage.getItem(recoveryKey);
                                    const parsed = raw ? JSON.parse(raw) : null;
                                    if (parsed?.snapshot) {
                                        pushUndo();
                                        applySnapshot(parsed.snapshot);
                                        markDirty();
                                    }
                                } catch {
                                    // ignore
                                }
                                setRecoveryAvailable(false);
                            }}
                            className="px-2.5 py-1 rounded bg-app-accent text-app-accent-text font-label text-[11px] font-semibold"
                        >
                            Restore edits
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                try {
                                    localStorage.removeItem(recoveryKey);
                                } catch {
                                    // ignore
                                }
                                setRecoveryAvailable(false);
                            }}
                            className="px-2.5 py-1 rounded border border-app-border bg-app-surface font-label text-[11px] text-app-secondary"
                        >
                            Dismiss
                        </button>
                    </div>
                </div>
            )}

            {/* Main 3-Pane Studio */}
            <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
                {/* Desktop Left Sidebar */}
                {!previewMode && (
                    <div className="hidden lg:flex min-h-0">
                        <EditorSidebar {...sidebarProps} />
                    </div>
                )}

                {/* Central Live Canvas */}
                <main className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8 flex flex-col items-center min-w-0 min-h-0 bg-app-bg">
                    <div
                        className={`${canvasMaxWidthClass} shrink-0 transition-all duration-200 rounded-xl border border-app-border bg-white shadow-[0_14px_38px_-16px_rgba(15,23,42,0.18)] overflow-hidden`}
                    >
                        {/* Framed Browser Chrome */}
                        <div className="h-9 px-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-1.5" aria-hidden="true">
                                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                            </div>
                            <span className="font-mono text-[11px] text-slate-500 truncate">
                                /sites/{project.slug}
                                {currentPageObj && currentPageObj.slug !== 'home'
                                    ? `/${currentPageObj.slug}`
                                    : ''}
                            </span>
                            <span className="font-label text-[11px] font-semibold text-teal-ink">
                                {previewMode ? 'Preview' : 'Click section to edit'}
                            </span>
                        </div>

                        {/* Independently Isolated Customer Website Renderer */}
                        <PublicSiteView
                            project={livePreviewProject}
                            viewportMode={
                                device === 'Mobile' ? 'mobile' : device === 'Tablet' ? 'tablet' : 'desktop'
                            }
                            onSelectSection={previewMode ? undefined : handleSelectSection}
                            activeEditorSection={previewMode ? undefined : selectedSection}
                            activePageSections={sections}
                            onNavigatePage={(slug) => {
                                const found = pages.find((p) => p.slug === slug || p.id === slug);
                                if (found) handleSelectPage(found.id);
                            }}
                        />
                    </div>
                </main>

                {/* Desktop Right Contextual Inspector */}
                {!previewMode && (
                    <div className="hidden lg:flex">
                        <EditorInspector
                            selectedSection={selectedSection}
                            sectionStyle={sectionStyles[selectedSection] || {}}
                            onStyleChange={(patch) => {
                                pushUndo();
                                setSectionStyles((prev) => ({
                                    ...prev,
                                    [selectedSection]: { ...(prev[selectedSection] || {}), ...patch },
                                }));
                                markDirty();
                            }}
                            onOpenAiAssistant={() => setActiveToolTab('ai')}
                            onOpenImagePicker={(target) => setPickingImageFor(target)}
                            headline={headline}
                            subheadline={subheadline}
                            heroBadge={heroBadge}
                            heroImage={heroImage}
                            heroImagePos={heroImagePos}
                            heroImageFit={heroImageFit}
                            cta={cta}
                            ctaTarget={blueprint.cta_strategy.primary_target}
                            onHeroChange={(patch) => {
                                pushUndo();
                                if (patch.headline !== undefined) setHeadline(patch.headline);
                                if (patch.subheadline !== undefined) setSubheadline(patch.subheadline);
                                if (patch.heroBadge !== undefined) setHeroBadge(patch.heroBadge);
                                if (patch.heroImage !== undefined) setHeroImage(patch.heroImage);
                                if (patch.heroImagePos !== undefined) setHeroImagePos(patch.heroImagePos);
                                if (patch.heroImageFit !== undefined) setHeroImageFit(patch.heroImageFit);
                                if (patch.cta !== undefined) setCta(patch.cta);
                                if (patch.ctaTarget !== undefined) {
                                    setBlueprint((b) => ({
                                        ...b,
                                        cta_strategy: { ...b.cta_strategy, primary_target: patch.ctaTarget! },
                                    }));
                                }
                                markDirty();
                            }}
                            storyTitle={storyTitle}
                            storyBody={storyBody}
                            onStoryChange={(patch) => {
                                pushUndo();
                                if (patch.storyTitle !== undefined) setStoryTitle(patch.storyTitle);
                                if (patch.storyBody !== undefined) setStoryBody(patch.storyBody);
                                markDirty();
                            }}
                            offerings={offerings}
                            onOfferingsChange={(next) => {
                                pushUndo();
                                setOfferings(next);
                                markDirty();
                            }}
                            gallery={gallery}
                            onGalleryChange={(next) => {
                                pushUndo();
                                setGallery(next);
                                markDirty();
                            }}
                            phone={phone}
                            address={address}
                            operatingHours={operatingHours}
                            onContactChange={(patch) => {
                                pushUndo();
                                if (patch.phone !== undefined) setPhone(patch.phone);
                                if (patch.address !== undefined) setAddress(patch.address);
                                if (patch.operatingHours !== undefined) setOperatingHours(patch.operatingHours);
                                markDirty();
                            }}
                            faqs={faqs}
                            onFaqsChange={(next) => {
                                pushUndo();
                                setFaqs(next);
                                markDirty();
                            }}
                        />
                    </div>
                )}
            </div>

            {/* Mobile / Tablet Bottom Bar & Drawers */}
            {!previewMode && (
                <>
                    <div className="lg:hidden border-t border-app-border bg-app-surface px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => {
                                setMobileInspectorOpen(false);
                                setMobileToolsOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-app-border bg-app-elevated font-label text-[12px] font-medium text-app-primary"
                        >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">tune</span>
                            Tools
                        </button>
                        <span className="font-label text-[12px] text-app-secondary truncate">
                            {selectedSection}
                        </span>
                        <button
                            type="button"
                            onClick={() => {
                                setMobileToolsOpen(false);
                                setMobileInspectorOpen(true);
                            }}
                            className="px-3.5 py-1.5 rounded-md bg-app-accent text-app-accent-text font-label text-[12px] font-semibold"
                        >
                            Edit {selectedSection}
                        </button>
                    </div>

                    {mobileToolsOpen && (
                        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
                            <div
                                className="fixed inset-0 bg-deep-navy/50"
                                onClick={() => setMobileToolsOpen(false)}
                                aria-hidden="true"
                            />
                            <div className="relative z-10 h-[78vh] bg-app-surface rounded-t-2xl border-t border-app-border flex flex-col overflow-hidden">
                                <div className="px-4 py-2.5 border-b border-app-border flex items-center justify-between shrink-0">
                                    <span className="font-label text-[12.5px] font-semibold text-app-primary">
                                        Design &amp; Site Tools
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setMobileToolsOpen(false)}
                                        className="font-label text-[12px] font-semibold text-app-secondary px-2 py-1"
                                    >
                                        Done
                                    </button>
                                </div>
                                <EditorSidebar {...sidebarProps} />
                            </div>
                        </div>
                    )}

                    {mobileInspectorOpen && (
                        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
                            <div
                                className="fixed inset-0 bg-deep-navy/50"
                                onClick={() => setMobileInspectorOpen(false)}
                                aria-hidden="true"
                            />
                            <div className="relative z-10 max-h-[75vh] bg-app-surface rounded-t-2xl border-t border-app-border flex flex-col overflow-hidden">
                                <div className="px-4 py-2 border-b border-app-border flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setMobileInspectorOpen(false)}
                                        className="font-label text-[12px] font-semibold text-app-secondary px-2 py-1"
                                    >
                                        Done
                                    </button>
                                </div>
                                <EditorInspector
                                    selectedSection={selectedSection}
                                    sectionStyle={sectionStyles[selectedSection] || {}}
                                    onStyleChange={(patch) => {
                                        pushUndo();
                                        setSectionStyles((prev) => ({
                                            ...prev,
                                            [selectedSection]: { ...(prev[selectedSection] || {}), ...patch },
                                        }));
                                        markDirty();
                                    }}
                                    onOpenAiAssistant={() => {
                                        setMobileInspectorOpen(false);
                                        setActiveToolTab('ai');
                                        setMobileToolsOpen(true);
                                    }}
                                    onOpenImagePicker={(target) => setPickingImageFor(target)}
                                    headline={headline}
                                    subheadline={subheadline}
                                    heroBadge={heroBadge}
                                    heroImage={heroImage}
                                    heroImagePos={heroImagePos}
                                    heroImageFit={heroImageFit}
                                    cta={cta}
                                    ctaTarget={blueprint.cta_strategy.primary_target}
                                    onHeroChange={(patch) => {
                                        pushUndo();
                                        if (patch.headline !== undefined) setHeadline(patch.headline);
                                        if (patch.subheadline !== undefined) setSubheadline(patch.subheadline);
                                        if (patch.heroBadge !== undefined) setHeroBadge(patch.heroBadge);
                                        if (patch.heroImage !== undefined) setHeroImage(patch.heroImage);
                                        if (patch.heroImagePos !== undefined) setHeroImagePos(patch.heroImagePos);
                                        if (patch.heroImageFit !== undefined) setHeroImageFit(patch.heroImageFit);
                                        if (patch.cta !== undefined) setCta(patch.cta);
                                        if (patch.ctaTarget !== undefined) {
                                            setBlueprint((b) => ({
                                                ...b,
                                                cta_strategy: { ...b.cta_strategy, primary_target: patch.ctaTarget! },
                                            }));
                                        }
                                        markDirty();
                                    }}
                                    storyTitle={storyTitle}
                                    storyBody={storyBody}
                                    onStoryChange={(patch) => {
                                        pushUndo();
                                        if (patch.storyTitle !== undefined) setStoryTitle(patch.storyTitle);
                                        if (patch.storyBody !== undefined) setStoryBody(patch.storyBody);
                                        markDirty();
                                    }}
                                    offerings={offerings}
                                    onOfferingsChange={(next) => {
                                        pushUndo();
                                        setOfferings(next);
                                        markDirty();
                                    }}
                                    gallery={gallery}
                                    onGalleryChange={(next) => {
                                        pushUndo();
                                        setGallery(next);
                                        markDirty();
                                    }}
                                    phone={phone}
                                    address={address}
                                    operatingHours={operatingHours}
                                    onContactChange={(patch) => {
                                        pushUndo();
                                        if (patch.phone !== undefined) setPhone(patch.phone);
                                        if (patch.address !== undefined) setAddress(patch.address);
                                        if (patch.operatingHours !== undefined) setOperatingHours(patch.operatingHours);
                                        markDirty();
                                    }}
                                    faqs={faqs}
                                    onFaqsChange={(next) => {
                                        pushUndo();
                                        setFaqs(next);
                                        markDirty();
                                    }}
                                />
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Image Picker Modal */}
            {pickingImageFor && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Choose image asset"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/60 p-4"
                    onClick={() => setPickingImageFor(null)}
                >
                    <div
                        className="w-full max-w-xl rounded-xl border border-app-border bg-app-surface p-5 space-y-4 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="font-title text-[16px] font-semibold text-app-primary">
                                Choose project photo
                            </h3>
                            <button
                                type="button"
                                onClick={() => setPickingImageFor(null)}
                                className="font-label text-[12px] text-app-secondary hover:text-app-primary"
                            >
                                Close
                            </button>
                        </div>

                        {image_assets.length === 0 ? (
                            <p className="font-body text-[13px] text-app-secondary py-6 text-center">
                                No uploaded photos available yet. Switch to the Media tab to upload your business photos.
                            </p>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[340px] overflow-y-auto">
                                {image_assets.map((img) => {
                                    const usedIn = imageUsageMap[img.url] || [];
                                    return (
                                        <button
                                            key={img.id}
                                            type="button"
                                            onClick={() => {
                                                pushUndo();
                                                if (pickingImageFor.type === 'hero') {
                                                    setHeroImage(img.url);
                                                } else if (pickingImageFor.type === 'offering') {
                                                    const next = [...offerings];
                                                    next[pickingImageFor.index] = {
                                                        ...next[pickingImageFor.index],
                                                        image: img.url,
                                                    };
                                                    setOfferings(next);
                                                } else if (pickingImageFor.type === 'gallery') {
                                                    if (!gallery.some((g) => g.url === img.url)) {
                                                        setGallery((prev) => [...prev, img]);
                                                    }
                                                }
                                                markDirty();
                                                setPickingImageFor(null);
                                            }}
                                            className="rounded-lg border border-app-border overflow-hidden text-left hover:border-teal transition-colors"
                                        >
                                            <img src={img.url} alt={img.title || img.file_name} className="w-full h-24 object-cover" />
                                            <div className="p-2">
                                                <p className="font-label text-[11.5px] font-medium text-app-primary truncate">
                                                    {img.title || img.file_name}
                                                </p>
                                                {usedIn.length > 0 && (
                                                    <p className="font-mono text-[9.5px] text-app-warning truncate">
                                                        Used: {usedIn.join(', ')}
                                                    </p>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Full Regenerate Modal powered by IntelligenceLoader */}
            {showRegenerateModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Regenerate website"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-deep-navy/60 p-4"
                    onClick={() => !regenBusy && setShowRegenerateModal(false)}
                >
                    <div className="w-full max-w-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
                        <IntelligenceLoader
                            compact
                            projectName={project.name}
                            activeStage="design"
                            completedStages={['receive', 'understand', 'discover', 'structure']}
                            status={regenError ? 'error' : regenBusy ? 'indeterminate' : 'idle'}
                            errorMessage={regenError}
                            onRetry={handleRegenerateFullSite}
                            onBack={() => setShowRegenerateModal(false)}
                            backLabel="Cancel"
                            message="Re-running synthesis will refresh your blueprint from your confirmed facts while preserving your uploaded assets."
                        />
                        {!regenBusy && !regenError && (
                            <div className="rounded-xl border border-app-border bg-app-surface px-5 py-3.5 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setShowRegenerateModal(false)}
                                    className="px-4 py-2 rounded-md border border-app-border font-label text-[13px] text-app-primary"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleRegenerateFullSite}
                                    className="px-5 py-2 rounded-md bg-app-accent text-app-accent-text font-label text-[13px] font-semibold"
                                >
                                    Confirm regenerate
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
