import React, { useState, useEffect } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    getThemeTokens,
    WebsiteThemeId,
    normalizeThemeId,
    DesignBlueprint,
    normalizeBlueprint,
    ThemeTokens,
} from '@/types/theme';
import HeroSection from '@/Components/PublicSite/HeroSection';
import OfferingsSection from '@/Components/PublicSite/OfferingsSection';
import StorySection from '@/Components/PublicSite/StorySection';
import GallerySection from '@/Components/PublicSite/GallerySection';
import { Container } from '@/Components/Layout/Container';
import { ImageCard } from '@/Components/Layout/ImageCard';

export interface OfferingItem {
    title: string;
    desc: string;
    badge?: string;
    features?: string[];
    image?: string | null;
}

export interface AmenityItem {
    name: string;
    icon?: string;
    desc: string;
}

export interface FaqItem {
    q: string;
    a: string;
}

export interface ImageAsset {
    id: number;
    file_name: string;
    title?: string;
    url: string;
    category?: string;
    page?: number | null;
    width?: number | null;
    height?: number | null;
    caption?: string;
}

export interface SectionStyleConfig {
    background?: 'default' | 'canvas' | 'surface' | 'alt';
    align?: 'default' | 'left' | 'center';
    spacing?: 'compact' | 'normal' | 'spacious';
}

export interface SitePageConfig {
    id: string;
    db_id?: number;
    title: string;
    slug: string;
    page_type?: string;
    sections: string[];
    section_overrides?: Record<string, any> | null;
    show_in_nav?: boolean;
    is_published?: boolean;
    sort_order?: number;
    seo_title?: string | null;
    seo_description?: string | null;
    og_image_url?: string | null;
    robots_index?: boolean;
}

export interface NavPageLink {
    id: string;
    title: string;
    slug: string;
    url: string;
    sections: string[];
    is_current?: boolean;
}

export interface ProjectData {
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
    sections_data: {
        blueprint?: DesignBlueprint;
        pages?: SitePageConfig[];
        section_styles?: Record<string, SectionStyleConfig>;
        sections?: string[];
        hidden?: string[];
        headline?: string;
        subheadline?: string;
        hero_badge?: string;
        hero_image?: string | null;
        cta?: string;
        story_title?: string;
        story_body?: string;
        story_headline?: string;
        story_text?: string;
        brand_identity?: {
            business_name?: string;
            brand_tagline?: string;
            logo_url?: string;
            secondary_logo_url?: string;
            founded_year?: string;
        };
        hero?: {
            heading?: string;
            subheading?: string;
            description?: string;
            cta_primary?: string;
            cta_secondary?: string;
            image?: string | null;
            hero_badge?: string;
        };
        about?: {
            heading?: string;
            subheading?: string;
            story_body?: string;
            founder_name?: string;
            founder_image_url?: string;
            founded_year?: string;
            stats_strip?: Array<{ label: string; value: string }>;
        };
        product_showcase?: {
            heading?: string;
            subheading?: string;
            categories?: Array<{
                category_name: string;
                description?: string;
                image_url?: string | null;
                badge?: string;
                items?: Array<{
                    name: string;
                    desc?: string;
                    egg_status?: string;
                    price?: string;
                }>;
            }>;
        };
        branches?: Array<{
            name: string;
            address: string;
            phone?: string;
            hours?: string;
            badge?: string;
            map_url?: string;
        }>;
        offerings?: OfferingItem[];
        services?: OfferingItem[];
        amenities?: AmenityItem[];
        gallery?: ImageAsset[];
        policies?: {
            check_in?: string;
            check_out?: string;
            cancellation?: string;
            schedule?: string;
            house_rules?: string[];
        };
        faqs?: FaqItem[];
        location_transit?: {
            address?: string;
            city?: string;
            transit_note?: string;
        };
        contact?: {
            name?: string | null;
            phone?: string | null;
            email?: string | null;
            address?: string | null;
            city?: string | null;
            hours?: string | null;
        };
        operating_hours?: string;
        address?: string;
        phone?: string;
        category_key?: string;
        hero_image_position?: 'center' | 'top' | 'bottom';
        hero_image_fit?: 'cover' | 'contain';
    } | null;
    image_assets?: ImageAsset[];
    nav_pages?: NavPageLink[];
    active_page?: SitePageConfig | null;
}

export interface PublicProps {
    project: ProjectData;
    viewportMode?: 'desktop' | 'tablet' | 'mobile';
    onSelectSection?: (section: string) => void;
    activeEditorSection?: string;
    activePageSections?: string[] | null;
    onNavigatePage?: (pageSlug: string) => void;
    seoTitle?: string;
}

const BG_COLOR_MAP: Record<string, string> = {
    canvas: 'transparent',
    surface: 'bg-surface',
    alt: 'bg-alt',
    none: 'transparent',
};

export default function PublicSiteView({
    project,
    viewportMode = 'desktop',
    onSelectSection,
    activeEditorSection,
    activePageSections = null,
    onNavigatePage,
    seoTitle,
}: PublicProps) {
    const isMobile = viewportMode === 'mobile';
    const isTablet = viewportMode === 'tablet';

    const rawTheme = project.theme_settings?.theme || 'elegant-premium';
    const tokens = getThemeTokens(rawTheme);
    const blueprint = normalizeBlueprint(project.sections_data?.blueprint);

    // Composition layer from blueprint
    const sectionsList = blueprint.sections || [];
    const sectionCompositionsMap: Record<string, any> = {};
    sectionsList.forEach((comp: any) => {
        if (comp && comp.id) {
            sectionCompositionsMap[comp.id] = comp;
        }
    });

    const motion = blueprint.motion;
    const interaction = blueprint.interaction;
    const imageTreatment = blueprint.image_treatment;
    const containerMaxWidth = blueprint.container.max_width;
    const sectionSpacing = blueprint.container.section_spacing;

    // Lightbox modal state for gallery
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
    // Active FAQ accordion state
    const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
    // Mobile navigation state
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    // Product category tab state
    const [selectedCategoryIdx, setSelectedCategoryIdx] = useState(0);

    const navPages = project.nav_pages || [];
    const hasMultiPageNav = navPages.length > 1;

    const logoUrl =
        project.sections_data?.brand_identity?.logo_url ||
        project.image_assets?.find((img) => img.category === 'logo' || img.file_name?.toLowerCase().includes('logo'))?.url ||
        project.sections_data?.gallery?.find((img) => img.category === 'logo' || img.file_name?.toLowerCase().includes('logo'))?.url ||
        null;

    const brandName = project.sections_data?.brand_identity?.business_name || project.name;
    const foundedYear = project.sections_data?.brand_identity?.founded_year || null;
    const productShowcase = project.sections_data?.product_showcase;
    const branches = project.sections_data?.branches || [];
    const aboutData = project.sections_data?.about;

    const headline = project.sections_data?.hero?.heading || project.sections_data?.headline || project.name;
    const subheadline = project.sections_data?.hero?.subheading || project.sections_data?.subheadline || project.description || (project.city ? `Located in ${project.city}.` : '');
    const heroBadge = project.sections_data?.hero?.hero_badge || project.sections_data?.hero_badge || [project.category, project.city].filter(Boolean).join(' · ');
    const explicitHeroImg = project.sections_data?.hero?.image !== undefined
        ? project.sections_data.hero.image
        : project.sections_data?.hero_image;
    const heroImage = explicitHeroImg !== undefined
        ? explicitHeroImg
        : (project.image_assets && project.image_assets.length > 0 ? project.image_assets[0].url : null);
    const heroPosClass = project.sections_data?.hero_image_position === 'top'
        ? 'object-top'
        : project.sections_data?.hero_image_position === 'bottom'
            ? 'object-bottom'
            : 'object-center';
    const heroFitClass = project.sections_data?.hero_image_fit === 'contain' ? 'object-contain' : 'object-cover';
    const cta = project.sections_data?.hero?.cta_primary || project.sections_data?.cta || (project.phone ? 'Call to Inquire' : 'Contact Us');

    const storyTitle = aboutData?.heading || project.sections_data?.story_title || project.sections_data?.story_headline || `About ${project.name}`;
    const storyBody = aboutData?.story_body || project.sections_data?.story_body || project.sections_data?.story_text || project.description || (project.city ? `Located in ${project.city}.` : '');

    const offerings = project.sections_data?.offerings || project.sections_data?.services || [];
    const amenities = project.sections_data?.amenities || [];
    const galleryItems = project.sections_data?.gallery || project.image_assets || [];
    const policies = project.sections_data?.policies;
    const faqs = project.sections_data?.faqs || [];
    const locationTransit = project.sections_data?.location_transit;
    const address = project.sections_data?.address || project.address;
    const phone = project.sections_data?.phone || project.phone;
    const operatingHours = project.sections_data?.operating_hours;
    const formattedAddress = address
        ? (project.city && address.toLowerCase().includes(project.city.toLowerCase())
            ? address
            : `${address}, ${project.city}`)
        : project.city;

    const orderedSections =
        activePageSections && activePageSections.length > 0
            ? activePageSections
            : project.sections_data?.sections ||
              (blueprint.section_order.length > 0
                  ? blueprint.section_order
                  : [
                        'Hero',
                        'Story',
                        'Accommodations',
                        'Amenities',
                        'Gallery',
                        'Location & Transit',
                        'Policies',
                        'FAQs',
                        'Contact',
                    ]);
    const hiddenSections = project.sections_data?.hidden || [];
    const activeSections = orderedSections.filter((s) => !hiddenSections.includes(s));
    const sectionStyles = project.sections_data?.section_styles || {};

    // Responsive grid helpers
    const gridCols3 = isMobile ? 'grid-cols-1 gap-6' : isTablet ? 'grid-cols-2 gap-6' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8';
    const gridCols2 = isMobile ? 'grid-cols-1 gap-4' : 'grid-cols-1 md:grid-cols-2 gap-6';

    // Helper: resolve a section's composition (blueprint > legacy style override > default)
    const getComposition = (sectionId: string) => {
        const comp = sectionCompositionsMap[sectionId];
        const legacy = sectionStyles[sectionId] || {};
        return {
            background: comp?.background ?? (legacy.background === 'default' ? 'canvas' : (legacy.background ?? 'canvas')),
            spacing: comp?.content_density ?? legacy.spacing ?? 'normal',
            align: comp?.alignment ?? (legacy.align === 'default' ? 'left' : (legacy.align ?? 'left')),
            ...comp,
        };
    };

    // Section vertical padding based on spacing
    const spacingPadding = (spacing: string) => {
        switch (spacing) {
            case 'compact': return isMobile ? 'py-10' : 'py-12 sm:py-16';
            case 'normal': return isMobile ? 'py-14' : 'py-20 sm:py-28';
            case 'spacious': return isMobile ? 'py-18' : 'py-24 sm:py-32';
            case 'generous': return isMobile ? 'py-24' : 'py-32 sm:py-40';
            default: return isMobile ? 'py-14' : 'py-20 sm:py-28';
        }
    };

    // Handle ESC key for lightbox and mobile nav
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setLightboxIndex(null);
                setMobileNavOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    return (
        <div
            className="public-site-root min-h-screen w-full max-w-full overflow-x-hidden break-words transition-colors duration-200"
            style={{
                backgroundColor: tokens.bgCanvas,
                color: tokens.textPrimary,
                fontFamily: tokens.fontBody,
            }}
        >
            <Head title={seoTitle || [project.name, project.city].filter(Boolean).join(' | ')} />

            {/* ========================================================================
                 NAVIGATION BAR
            ======================================================================== */}
            <nav
                className={`sticky top-0 z-40 transition-all ${tokens.navClass}`}
                style={{ backgroundColor: interaction.nav_type === 'none' ? 'transparent' : undefined }}
            >
                <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-8">
                    {hasMultiPageNav ? (
                        onNavigatePage ? (
                            <button
                                type="button"
                                onClick={() => onNavigatePage('home')}
                                className="flex items-center gap-2.5 sm:gap-3.5 hover:opacity-90 max-w-[280px] sm:max-w-md shrink-0 text-left"
                            >
                                {logoUrl && (
                                    <img
                                        src={logoUrl}
                                        alt={brandName}
                                        className="h-8 sm:h-10 w-auto max-w-[120px] sm:max-w-[150px] object-contain rounded"
                                    />
                                )}
                                <span style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-lg' : 'text-xl sm:text-2xl'} font-bold tracking-tight truncate`}>
                                    {brandName}
                                </span>
                            </button>
                        ) : (
                            <Link
                                href={`/sites/${project.slug}`}
                                className="flex items-center gap-2.5 sm:gap-3.5 hover:opacity-90 max-w-[280px] sm:max-w-md shrink-0"
                            >
                                {logoUrl && (
                                    <img
                                        src={logoUrl}
                                        alt={brandName}
                                        className="h-8 sm:h-10 w-auto max-w-[120px] sm:max-w-[150px] object-contain rounded"
                                    />
                                )}
                                <span style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-lg' : 'text-xl sm:text-2xl'} font-bold tracking-tight truncate`}>
                                    {brandName}
                                </span>
                            </Link>
                        )
                    ) : (
                        <a
                            href="#"
                            className="flex items-center gap-2.5 sm:gap-3.5 hover:opacity-90 max-w-[280px] sm:max-w-md shrink-0"
                        >
                            {logoUrl && (
                                <img
                                    src={logoUrl}
                                    alt={brandName}
                                    className="h-8 sm:h-10 w-auto max-w-[120px] sm:max-w-[150px] object-contain rounded"
                                />
                            )}
                            <span style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-lg' : 'text-xl sm:text-2xl'} font-bold tracking-tight truncate`}>
                                {brandName}
                            </span>
                        </a>
                    )}

                    {/* Desktop Menu */}
                    <div className={`${isMobile ? 'hidden' : 'hidden lg:flex'} items-center gap-6 text-sm font-medium`}>
                        {hasMultiPageNav ? (
                            navPages.map((np) =>
                                onNavigatePage ? (
                                    <button
                                        key={np.slug}
                                        type="button"
                                        onClick={() => onNavigatePage(np.slug)}
                                        className={`transition-all duration-150 hover:underline underline-offset-4 ${np.is_current ? 'opacity-100 font-semibold underline' : 'opacity-80 hover:opacity-100'}`}
                                    >
                                        {np.title}
                                    </button>
                                ) : (
                                    <Link
                                        key={np.slug}
                                        href={np.url}
                                        className={`transition-all duration-150 hover:underline underline-offset-4 ${np.is_current ? 'opacity-100 font-semibold underline' : 'opacity-80 hover:opacity-100'}`}
                                    >
                                        {np.title}
                                    </Link>
                                )
                            )
                        ) : (
                            <>
                                {activeSections.includes('Story') && (
                                    <a href="#story" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                        Story
                                    </a>
                                )}
                                {(productShowcase?.categories || activeSections.includes('Product Showcase')) && (
                                    <a href="#products" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                        Specialties
                                    </a>
                                )}
                                {(activeSections.includes('Accommodations') || activeSections.includes('Services') || activeSections.includes('Offerings')) && !productShowcase && (
                                    <a href="#offerings" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                        {project.category.toLowerCase().includes('hotel') || project.category.toLowerCase().includes('lodg') ? 'Accommodations' : 'Offerings'}
                                    </a>
                                )}
                                {branches.length > 0 && (
                                    <a href="#branches" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                        Branches
                                    </a>
                                )}
                                {activeSections.includes('Amenities') && amenities.length > 0 && (
                                    <a href="#amenities" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                        Amenities
                                    </a>
                                )}
                                {activeSections.includes('Gallery') && galleryItems.length > 0 && (
                                    <a href="#gallery" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                        Gallery
                                    </a>
                                )}
                                {activeSections.includes('FAQs') && faqs.length > 0 && (
                                    <a href="#faqs" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                        FAQs
                                    </a>
                                )}
                            </>
                        )}
                        <a
                            href={activeSections.includes('Contact') ? '#contact' : `/sites/${project.slug}#contact`}
                            className={`px-5 py-2 text-xs font-semibold shadow-xs transition-transform duration-150 active:scale-95 ${tokens.buttonPrimaryClass} ${tokens.radiusButton}`}
                        >
                            Contact
                        </a>
                    </div>

                    {/* Mobile & Tablet Hamburger */}
                    <button
                        type="button"
                        onClick={() => setMobileNavOpen(!mobileNavOpen)}
                        className={`p-2 ${isMobile ? 'block' : 'lg:hidden'} rounded-lg focus:outline-none transition hover:opacity-80`}
                        aria-label="Toggle navigation menu"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {mobileNavOpen ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                            )}
                        </svg>
                    </button>
                </div>

                {/* Mobile Drawer */}
                {mobileNavOpen && (
                    <div className={`${isMobile ? 'block' : 'lg:hidden'} border-t px-4 py-3 space-y-1.5 shadow-lg transition-all animate-in fade-in duration-150`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                        {hasMultiPageNav ? (
                            navPages.map((np) =>
                                onNavigatePage ? (
                                    <button
                                        key={np.slug}
                                        type="button"
                                        onClick={() => {
                                            onNavigatePage(np.slug);
                                            setMobileNavOpen(false);
                                        }}
                                        className={`w-full text-left block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10 ${np.is_current ? 'font-bold underline' : ''}`}
                                    >
                                        {np.title}
                                    </button>
                                ) : (
                                    <Link
                                        key={np.slug}
                                        href={np.url}
                                        onClick={() => setMobileNavOpen(false)}
                                        className={`block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10 ${np.is_current ? 'font-bold underline' : ''}`}
                                    >
                                        {np.title}
                                    </Link>
                                )
                            )
                        ) : (
                            <>
                                {activeSections.includes('Story') && (
                                    <a href="#story" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                        Story
                                    </a>
                                )}
                                {(productShowcase?.categories || activeSections.includes('Product Showcase')) && (
                                    <a href="#products" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                        Specialties
                                    </a>
                                )}
                                {(activeSections.includes('Accommodations') || activeSections.includes('Services') || activeSections.includes('Offerings')) && !productShowcase && (
                                    <a href="#offerings" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                        {project.category.toLowerCase().includes('hotel') || project.category.toLowerCase().includes('lodg') ? 'Accommodations' : 'Offerings'}
                                    </a>
                                )}
                                {branches.length > 0 && (
                                    <a href="#branches" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                        Branches
                                    </a>
                                )}
                                {activeSections.includes('Amenities') && amenities.length > 0 && (
                                    <a href="#amenities" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                        Amenities
                                    </a>
                                )}
                                {activeSections.includes('Gallery') && galleryItems.length > 0 && (
                                    <a href="#gallery" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                        Photo Gallery
                                    </a>
                                )}
                                {activeSections.includes('FAQs') && faqs.length > 0 && (
                                    <a href="#faqs" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                        FAQs
                                    </a>
                                )}
                            </>
                        )}
                        <div className="pt-2">
                            <a
                                href={activeSections.includes('Contact') ? '#contact' : `/sites/${project.slug}#contact`}
                                onClick={() => setMobileNavOpen(false)}
                                className={`block text-center py-2.5 text-xs font-semibold shadow-xs transition-transform duration-150 active:scale-95 ${tokens.buttonPrimaryClass} ${tokens.radiusButton}`}
                            >
                                Contact
                            </a>
                        </div>
                    </div>
                )}
            </nav>

            {/* ========================================================================
                 DYNAMIC SECTION RENDERING
            ======================================================================== */}
            <main>
                {activeSections.map((s) => {
                    const comp = getComposition(s);
                    const isSelected = Boolean(onSelectSection && activeEditorSection === s);
                    const customBg = comp.background === 'surface' ? tokens.bgSurface : comp.background === 'alt' ? tokens.bgAlt : comp.background === 'canvas' ? tokens.bgCanvas : undefined;
                    const bgClass = comp.background === 'surface' ? 'bg-surface' : comp.background === 'alt' ? 'bg-alt' : 'bg-transparent';
                    const pad = spacingPadding(comp.spacing);

                    return (
                        <div
                            key={s}
                            data-section-id={s}
                            data-emphasis={comp.emphasis}
                            onClick={onSelectSection ? () => onSelectSection(s) : undefined}
                            style={customBg ? { backgroundColor: customBg } : undefined}
                            className={`relative transition-shadow duration-150 ${pad} ${bgClass} ${
                                onSelectSection ? 'group/editor-section cursor-pointer hover:ring-2 hover:ring-teal/50 hover:ring-inset' : ''
                            } ${
                                isSelected ? 'ring-2 ring-teal ring-inset' : ''
                            }`}
                        >
                            {onSelectSection && (
                                <div
                                    className={`pointer-events-none absolute left-3 top-3 z-30 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-label text-[11px] font-semibold shadow-sm transition-opacity ${
                                        isSelected
                                            ? 'opacity-100 bg-teal text-deep-navy'
                                            : 'opacity-0 group-hover/editor-section:opacity-95 bg-deep-navy text-white'
                                    }`}
                                >
                                    <span>{s}</span>
                                    {isSelected && <span className="font-mono text-[10px] opacity-80">· Editing</span>}
                                </div>
                            )}

                            {/* HERO SECTION */}
                            {s === 'Hero' && (
                                <HeroSection
                                    variant={blueprint.hero_variant}
                                    tokens={tokens}
                                    isMobile={isMobile}
                                    isTablet={isTablet}
                                    headline={headline}
                                    subheadline={subheadline}
                                    heroBadge={heroBadge}
                                    heroImage={heroImage}
                                    heroFitClass={heroFitClass}
                                    heroPosClass={heroPosClass}
                                    ctaLabel={cta || blueprint.cta_strategy.primary_label}
                                    ctaTarget={blueprint.cta_strategy.primary_target || (productShowcase?.categories ? '#products' : '#contact')}
                                    ctaStyle={blueprint.cta_strategy.style}
                                    brandName={brandName}
                                    city={project.city}
                                    category={project.category}
                                    phone={phone}
                                    operatingHours={operatingHours}
                                    composition={comp}
                                    motion={motion}
                                    onSelectSection={onSelectSection}
                                />
                            )}

                            {/* STORY & HERITAGE SECTION */}
                            {s === 'Story' && (
                                <StorySection
                                    variant={blueprint.story_variant}
                                    tokens={tokens}
                                    isMobile={isMobile}
                                    isTablet={isTablet}
                                    storyTitle={storyTitle}
                                    storyBody={storyBody}
                                    subheading={aboutData?.subheading}
                                    founderName={aboutData?.founder_name}
                                    founderImageUrl={aboutData?.founder_image_url}
                                    foundedYear={foundedYear}
                                    statsStrip={aboutData?.stats_strip}
                                    composition={comp}
                                    motion={motion}
                                />
                            )}

                            {/* ACCOMMODATIONS / OFFERINGS SECTION */}
                            {(s === 'Accommodations' || s === 'Menu & Specialties' || s === 'Our Services' || s === 'Featured Products' || s === 'Offerings' || s === 'Services') && (
                                <OfferingsSection
                                    variant={blueprint.offerings_variant}
                                    sectionTitle={s}
                                    tokens={tokens}
                                    isMobile={isMobile}
                                    isTablet={isTablet}
                                    offerings={offerings}
                                    composition={comp}
                                    motion={motion}
                                />
                            )}

                            {/* PRODUCT SHOWCASE / SPECIALTIES (Bakery & Dining) */}
                            {(s === 'Product Showcase' || (s === 'Offerings' && productShowcase?.categories && productShowcase.categories.length > 0 && !activeSections.includes('Product Showcase'))) && productShowcase?.categories && productShowcase.categories.length > 0 && (
                                <section id="products" className={pad} style={{ backgroundColor: customBg }}>
                                    <Container maxWidth={containerMaxWidth}>
                                        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 space-y-2">
                                            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                                Artisanal Selection
                                            </span>
                                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                                {productShowcase.heading || 'Handcrafted Specialties'}
                                            </h2>
                                            {productShowcase.subheading && (
                                                <p className="text-xs sm:text-sm" style={{ color: tokens.textMuted }}>
                                                    {productShowcase.subheading}
                                                </p>
                                            )}
                                        </div>

                                        {/* Category Navigation Pills */}
                                        <div className="flex flex-wrap items-center justify-center gap-2 mb-8 sm:mb-12">
                                            {productShowcase.categories.map((cat, cIdx) => (
                                                <button
                                                    key={cIdx}
                                                    type="button"
                                                    onClick={() => setSelectedCategoryIdx(cIdx)}
                                                    className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-full border transition-all duration-150 active:scale-95 ${
                                                        selectedCategoryIdx === cIdx
                                                            ? `${tokens.buttonPrimaryClass} shadow-md`
                                                            : 'hover:opacity-80'
                                                    }`}
                                                    style={
                                                        selectedCategoryIdx !== cIdx
                                                            ? {
                                                                  backgroundColor: tokens.bgSurface,
                                                                  borderColor: tokens.borderSubtle,
                                                                  color: tokens.textSecondary,
                                                              }
                                                            : undefined
                                                    }
                                                >
                                                    {cat.category_name}
                                                </button>
                                            ))}
                                        </div>

                                        {/* Active Category Spotlight */}
                                        {productShowcase.categories[selectedCategoryIdx] && (
                                            <div className={`grid gap-8 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-12'} items-start`}>
                                                <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-5'} space-y-4`}>
                                                    {productShowcase.categories[selectedCategoryIdx].image_url ? (
                                                        <ImageCard
                                                            src={productShowcase.categories[selectedCategoryIdx].image_url!}
                                                            alt={productShowcase.categories[selectedCategoryIdx].category_name}
                                                            aspectRatio="4:3"
                                                            crop="center"
                                                            height={isMobile ? 'h-52' : 'h-72'}
                                                            hoverLift={false}
                                                            rounded={tokens.radiusCard}
                                                            border
                                                            style={{ borderColor: tokens.borderAccent, backgroundColor: tokens.bgSurface } as React.CSSProperties}
                                                        />
                                                    ) : null}
                                                    <div className="p-5 border" style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                        <div className="flex items-center justify-between mb-2">
                                                            <h3 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-lg">
                                                                {productShowcase.categories[selectedCategoryIdx].category_name}
                                                            </h3>
                                                            {productShowcase.categories[selectedCategoryIdx].badge && (
                                                                <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium ${tokens.badgeClass}`}>
                                                                    {productShowcase.categories[selectedCategoryIdx].badge}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs sm:text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                            {productShowcase.categories[selectedCategoryIdx].description}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-7'} space-y-3.5`}>
                                                    {productShowcase.categories[selectedCategoryIdx].items?.map((item, iIdx) => (
                                                        <div
                                                            key={iIdx}
                                                            className={`p-4 sm:p-5 border transition-all hover:shadow-sm ${tokens.radiusCard}`}
                                                            style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                                                        >
                                                            <div className="flex items-start justify-between gap-3">
                                                                <div className="min-w-0">
                                                                    <h4 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-sm sm:text-base">
                                                                        {item.name}
                                                                    </h4>
                                                                    {item.desc && (
                                                                        <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                                            {item.desc}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                                {item.price && (
                                                                    <span className="font-bold text-sm sm:text-base shrink-0" style={{ color: tokens.accentPrimary }}>
                                                                        {item.price}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {item.egg_status && (
                                                                <div className="mt-2.5 flex items-center gap-1.5">
                                                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border" style={{ backgroundColor: tokens.accentSoft, color: tokens.accentPrimary, borderColor: tokens.borderAccent }}>
                                                                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tokens.accentPrimary }} />
                                                                        {item.egg_status}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </Container>
                                </section>
                            )}

                            {/* BRANCH LOCATIONS */}
                            {(s === 'Branches' || (s === 'Location & Transit' && !activeSections.includes('Branches'))) && branches.length > 0 && (
                                <section id="branches" className={pad} style={{ backgroundColor: customBg }}>
                                    <Container maxWidth={containerMaxWidth}>
                                        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 space-y-2">
                                            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                                {project.city ? `Visit Us In ${project.city}` : 'Visit Us'}
                                            </span>
                                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                                Our Locations &amp; Branches
                                            </h2>
                                            <p className="text-xs sm:text-sm" style={{ color: tokens.textMuted }}>
                                                {project.city
                                                    ? `${branches.length} convenient location${branches.length === 1 ? '' : 's'} in ${project.city}.`
                                                    : `${branches.length} convenient location${branches.length === 1 ? '' : 's'}.`}
                                            </p>
                                        </div>

                                        <div className={`grid ${isMobile ? 'grid-cols-1 gap-4' : 'grid-cols-1 md:grid-cols-3 gap-6'}`}>
                                            {branches.map((br, bIdx) => (
                                                <div
                                                    key={bIdx}
                                                    className={`p-6 border flex flex-col justify-between h-full transition-all hover:shadow-md ${tokens.radiusCard}`}
                                                    style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                                                >
                                                    <div className="space-y-3">
                                                        {br.badge && (
                                                            <span className={`text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-full inline-block ${tokens.badgeClass}`}>
                                                                {br.badge}
                                                            </span>
                                                        )}
                                                        <h3 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-lg">
                                                            {br.name}
                                                        </h3>
                                                        <p className="text-xs sm:text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                            📍 {br.address}
                                                        </p>
                                                        {br.hours && (
                                                            <p className="text-xs flex items-center gap-1.5" style={{ color: tokens.textMuted }}>
                                                                <span>🕒</span> {br.hours}
                                                            </p>
                                                        )}
                                                        {br.phone && (
                                                            <p className="text-xs font-medium" style={{ color: tokens.accentPrimary }}>
                                                                📞 <a href={`tel:${br.phone.replace(/[^0-9+]/g, '')}`} className="hover:underline">{br.phone}</a>
                                                            </p>
                                                        )}
                                                    </div>

                                                    <div className="pt-4 mt-4 border-t" style={{ borderColor: tokens.borderSubtle }}>
                                                        <a
                                                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${project.name} ${br.name} ${br.address}`)}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-xs font-semibold inline-flex items-center gap-1.5 transition-colors hover:underline"
                                                            style={{ color: tokens.accentPrimary }}
                                                        >
                                                            <span>Directions in Google Maps</span>
                                                            <span className="transition-transform group-hover:translate-x-0.5">↗</span>
                                                        </a>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </Container>
                                </section>
                            )}

                            {/* AMENITIES & FACILITIES GRID */}
                            {(s === 'Amenities' || s === 'Dining Atmosphere' || s === 'Why Choose Us' || s === 'Quality & Craft' || s === 'Highlights') && amenities.length > 0 && (
                                <section id="amenities" className={pad} style={{ backgroundColor: customBg }}>
                                    <Container maxWidth={containerMaxWidth}>
                                        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-2">
                                            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                                Comfort & Conveniences
                                            </span>
                                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                                Property Amenities & Features
                                            </h2>
                                            <p className="text-xs sm:text-sm" style={{ color: tokens.textMuted }}>
                                                Every detail arranged to deliver a comfortable, seamless stay for all guests.
                                            </p>
                                        </div>

                                        <div className={`grid ${isMobile ? 'grid-cols-1 gap-3' : isTablet ? 'grid-cols-2 gap-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'}`}>
                                            {amenities.map((amenity, aIdx) => (
                                                <div
                                                    key={aIdx}
                                                    className={`p-5 border transition-all hover:shadow-md ${tokens.radiusCard}`}
                                                    style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                                                >
                                                    <div className="flex items-center gap-3 mb-2.5">
                                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: tokens.accentSoft, color: tokens.accentPrimary }}>
                                                            <span className="text-base">★</span>
                                                        </div>
                                                        <h3 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-sm sm:text-base">
                                                            {amenity.name}
                                                        </h3>
                                                    </div>
                                                    <p className="text-xs leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                        {amenity.desc}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </Container>
                                </section>
                            )}

                            {/* PHOTO GALLERY WITH LIGHTBOX */}
                            {s === 'Gallery' && galleryItems.length > 0 && (
                                <GallerySection
                                    variant={blueprint.gallery_variant}
                                    tokens={tokens}
                                    isMobile={isMobile}
                                    isTablet={isTablet}
                                    items={galleryItems}
                                    onOpenLightbox={(idx) => setLightboxIndex(idx)}
                                    composition={comp}
                                    motion={motion}
                                />
                            )}

                            {/* POLICIES & OPERATING SCHEDULE */}
                            {s === 'Policies' && policies && (policies.check_in || policies.check_out || policies.cancellation || policies.schedule || (policies.house_rules && policies.house_rules.length > 0)) && (
                                <section id="policies" className={pad} style={{ backgroundColor: customBg }}>
                                    <Container maxWidth="constrained">
                                        <div className="text-center mb-8 sm:mb-10">
                                            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                                {policies.check_in || policies.check_out ? 'Guest Guidelines' : 'Schedule & Guidelines'}
                                            </span>
                                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl'} font-bold mt-1`}>
                                                {policies.check_in || policies.check_out || policies.cancellation
                                                    ? 'Policies & Check-in Schedule'
                                                    : 'Operating Hours & Guidelines'}
                                            </h2>
                                        </div>

                                        <div className={`grid gap-4 sm:gap-6 ${isMobile ? 'grid-cols-1' : 'md:grid-cols-3'} mb-6 sm:mb-8`}>
                                            {policies.check_in && (
                                                <div className={`p-5 text-center border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                    <span className="text-xs uppercase font-semibold tracking-wider" style={{ color: tokens.textMuted }}>Check-in</span>
                                                    <p style={{ fontFamily: tokens.fontHeading, color: tokens.accentPrimary }} className="text-xl sm:text-2xl font-bold mt-1">{policies.check_in}</p>
                                                </div>
                                            )}
                                            {policies.check_out && (
                                                <div className={`p-5 text-center border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                    <span className="text-xs uppercase font-semibold tracking-wider" style={{ color: tokens.textMuted }}>Check-out</span>
                                                    <p style={{ fontFamily: tokens.fontHeading, color: tokens.textPrimary }} className="text-xl sm:text-2xl font-bold mt-1">{policies.check_out}</p>
                                                </div>
                                            )}
                                            {policies.cancellation && (
                                                <div className={`p-5 text-center border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                    <span className="text-xs uppercase font-semibold tracking-wider" style={{ color: tokens.textMuted }}>Cancellation</span>
                                                    <p className="text-xs sm:text-sm font-medium mt-1 leading-snug" style={{ color: tokens.textSecondary }}>{policies.cancellation}</p>
                                                </div>
                                            )}
                                            {policies.schedule && (
                                                <div className={`p-5 text-center border ${tokens.radiusCard} ${!policies.check_in && !policies.check_out && !policies.cancellation ? 'md:col-span-3 max-w-md mx-auto w-full' : ''}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                    <span className="text-xs uppercase font-semibold tracking-wider" style={{ color: tokens.textMuted }}>Opening Hours</span>
                                                    <p style={{ fontFamily: tokens.fontHeading, color: tokens.textPrimary }} className="text-base sm:text-lg font-bold mt-1">{policies.schedule}</p>
                                                </div>
                                            )}
                                        </div>

                                        {policies.house_rules && policies.house_rules.length > 0 && (
                                            <div className={`p-5 sm:p-6 border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-3" style={{ color: tokens.accentPrimary }}>House Guidelines</h4>
                                                <ul className={`grid gap-2 ${isMobile ? 'grid-cols-1' : 'sm:grid-cols-2'} text-xs`} style={{ color: tokens.textSecondary }}>
                                                    {policies.house_rules.map((rule, rIdx) => (
                                                        <li key={rIdx} className="flex items-center gap-2">
                                                            <span className="text-amber-600 font-bold">✦</span>
                                                            <span>{rule}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </Container>
                                </section>
                            )}

                            {/* FREQUENTLY ASKED QUESTIONS */}
                            {s === 'FAQs' && faqs.length > 0 && (
                                <section id="faqs" className={pad} style={{ backgroundColor: customBg }}>
                                    <Container maxWidth="constrained">
                                        <div className="text-center mb-8 sm:mb-12 space-y-2">
                                            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                                Helpful Answers
                                            </span>
                                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                                Frequently Asked Questions
                                            </h2>
                                        </div>

                                        <div className="space-y-3">
                                            {faqs.map((faq, fIdx) => (
                                                <div
                                                    key={fIdx}
                                                    className={`border overflow-hidden transition-all ${tokens.radiusCard}`}
                                                    style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => setExpandedFaq(expandedFaq === fIdx ? null : fIdx)}
                                                        className="w-full flex items-center justify-between p-4 sm:p-5 text-left text-sm sm:text-base font-semibold focus:outline-none transition-colors hover:opacity-85"
                                                        style={{ fontFamily: tokens.fontHeading, color: tokens.textPrimary }}
                                                    >
                                                        <span className="pr-4 leading-snug">{faq.q}</span>
                                                        <span
                                                            className="text-xl font-normal shrink-0 transition-transform duration-200"
                                                            style={{ color: tokens.accentPrimary }}
                                                        >
                                                            {expandedFaq === fIdx ? '−' : '+'}
                                                        </span>
                                                    </button>
                                                    {expandedFaq === fIdx && (
                                                        <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1 text-xs sm:text-sm leading-relaxed border-t" style={{ borderColor: tokens.borderSubtle, color: tokens.textSecondary }}>
                                                            {faq.a}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </Container>
                                </section>
                            )}

                            {/* LOCATION & TRANSIT SECTION */}
                            {s === 'Location & Transit' && (
                                <section id="location" className={pad} style={{ backgroundColor: customBg }}>
                                    <Container maxWidth={containerMaxWidth}>
                                        <div className={`flex ${isMobile ? 'flex-col' : 'flex-col md:flex-row md:items-end justify-between'} mb-8 sm:mb-12 gap-3`}>
                                            <div>
                                                <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                                    Location & Accessibility
                                                </span>
                                                <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold mt-1`}>
                                                    Getting Here & Transit
                                                </h2>
                                            </div>
                                            <p className="text-xs sm:text-sm max-w-md" style={{ color: tokens.textMuted }}>
                                                {formattedAddress}
                                            </p>
                                        </div>

                                        <div className={`grid ${gridCols2}`}>
                                            <div className={`p-5 sm:p-6 border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                <span className="text-2xl mb-2 block">📍</span>
                                                <h3 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-base mb-1">Property Address</h3>
                                                <p className="text-xs sm:text-sm" style={{ color: tokens.textSecondary }}>{address || project.city}</p>
                                                {address && (
                                                    <a
                                                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${project.name} ${address} ${project.city}`)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-xs font-semibold underline mt-3 inline-block"
                                                        style={{ color: tokens.accentPrimary }}
                                                    >
                                                        Open in Google Maps ↗
                                                    </a>
                                                )}
                                            </div>

                                            {locationTransit?.transit_note && (
                                                <div className={`p-5 sm:p-6 border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                    <span className="text-2xl mb-2 block">🚗</span>
                                                    <h3 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-base mb-1">Transit & Access</h3>
                                                    <p className="text-xs sm:text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                        {locationTransit.transit_note}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </Container>
                                </section>
                            )}

                            {/* CONTACT & INQUIRIES SECTION */}
                            {(s === 'Contact' || s === 'Location & Contact' || s === 'Hours & Location' || s === 'Reservations & Contact' || s === 'Contact & Consultation' || s === 'Contact & Visit' || s === 'Contact Us') && (
                                <section id="contact" className={pad} style={{ backgroundColor: customBg }}>
                                    <Container maxWidth={containerMaxWidth}>
                                        <div className={`grid gap-8 sm:gap-12 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
                                            <div className={`${isMobile ? 'col-span-1 space-y-4' : 'lg:col-span-6 space-y-6'}`}>
                                                <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                                    Location & Inquiries
                                                </span>
                                                <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                                    We Look Forward to Your Visit
                                                </h2>
                                                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                    {project.city ? `Located in ${project.city}. ` : ''}Use the contact details below for direct inquiries.
                                                </p>

                                                <div className="space-y-4 pt-2 text-xs sm:text-sm">
                                                    {address && (
                                                        <div className="flex items-start gap-3">
                                                            <span className="text-lg shrink-0">📍</span>
                                                            <div>
                                                                <p className="font-semibold">Address</p>
                                                                <p style={{ color: tokens.textSecondary }}>{formattedAddress}</p>
                                                                <a
                                                                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${project.name} ${address} ${project.city}`)}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="text-xs font-semibold underline mt-1 inline-block"
                                                                    style={{ color: tokens.accentPrimary }}
                                                                >
                                                                    Open in Google Maps ↗
                                                                </a>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {phone && (
                                                        <div className="flex items-start gap-3">
                                                            <span className="text-lg shrink-0">📞</span>
                                                            <div>
                                                                <p className="font-semibold">Telephone Inquiries</p>
                                                                <a href={`tel:${phone.replace(/[^0-9+]/g, '')}`} className="font-medium hover:underline" style={{ color: tokens.accentPrimary }}>
                                                                    {phone}
                                                                </a>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {operatingHours && (
                                                        <div className="flex items-start gap-3">
                                                            <span className="text-lg shrink-0">🕒</span>
                                                            <div>
                                                                <p className="font-semibold">Operating Schedule</p>
                                                                <p style={{ color: tokens.textSecondary }}>{operatingHours}</p>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {locationTransit?.transit_note && (
                                                        <div className="flex items-start gap-3">
                                                            <span className="text-lg shrink-0">🚗</span>
                                                            <div>
                                                                <p className="font-semibold">Transit & Accessibility</p>
                                                                <p style={{ color: tokens.textSecondary }}>{locationTransit.transit_note}</p>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Direct Channels & Visiting Actions Card */}
                                            <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-6'}`}>
                                                <div className={`${isMobile ? 'p-5' : 'p-8'} border ${tokens.radiusCard} ${tokens.shadowCard} space-y-5`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                    <div>
                                                        <h3 style={{ fontFamily: tokens.fontHeading }} className="text-xl sm:text-2xl font-bold mb-1">
                                                            Connect With {project.name}
                                                        </h3>
                                                        <p className="text-xs leading-relaxed" style={{ color: tokens.textMuted }}>
                                                            Reach out through the verified direct channels below.
                                                        </p>
                                                    </div>

                                                    <div className="space-y-3">
                                                        {phone && (
                                                            <a
                                                                href={`tel:${phone.replace(/[^0-9+]/g, '')}`}
                                                                className={`w-full py-3 px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 ${tokens.buttonPrimaryClass} ${tokens.radiusButton}`}
                                                            >
                                                                Call {phone}
                                                            </a>
                                                        )}

                                                        {project.sections_data?.contact?.email && (
                                                            <a
                                                                href={`mailto:${project.sections_data.contact.email}`}
                                                                className={`w-full py-3 px-4 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 ${tokens.buttonSecondaryClass} ${tokens.radiusButton}`}
                                                            >
                                                                Email {project.sections_data.contact.email}
                                                            </a>
                                                        )}

                                                        {(address || project.city) && (
                                                            <a
                                                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${project.name} ${address || ''} ${project.city}`)}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className={`w-full py-3 px-4 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 ${tokens.buttonSecondaryClass} ${tokens.radiusButton}`}
                                                            >
                                                                Get Directions on Google Maps ↗
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </Container>
                                </section>
                            )}
                        </div>
                    );
                })
            }
        </main>

            {/* LIGHTBOX MODAL */}
            {lightboxIndex !== null && galleryItems[lightboxIndex] && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 backdrop-blur-sm"
                    onClick={() => setLightboxIndex(null)}
                >
                    <div
                        className="relative max-h-[90vh] max-w-5xl overflow-hidden rounded-xl bg-black"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => setLightboxIndex(null)}
                            className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur hover:bg-white/40"
                        >
                            ✕
                        </button>

                        <img
                            src={galleryItems[lightboxIndex].url}
                            alt={galleryItems[lightboxIndex].title || galleryItems[lightboxIndex].file_name}
                            className="max-h-[75vh] w-auto mx-auto object-contain"
                        />

                        <div className="p-3 text-center text-white bg-black/80">
                            <p className="text-sm font-semibold">{galleryItems[lightboxIndex].title || galleryItems[lightboxIndex].file_name}</p>
                            <p className="text-[11px] text-white/60 mt-0.5">
                                Image {lightboxIndex + 1} of {galleryItems.length}
                            </p>
                        </div>

                        {galleryItems.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setLightboxIndex((lightboxIndex - 1 + galleryItems.length) % galleryItems.length)}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/40"
                                >
                                    ‹
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setLightboxIndex((lightboxIndex + 1) % galleryItems.length)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/40"
                                >
                                    ›
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* PUBLIC FOOTER */}
            <footer className={`mt-14 sm:mt-20 px-6 py-10 sm:px-8 sm:py-12 ${tokens.footerClass}`}>
                <div className={`mx-auto max-w-7xl flex ${isMobile ? 'flex-col text-center gap-6' : 'flex-col md:flex-row items-center justify-between gap-6'} text-xs`}>
                    <div className="flex items-center gap-3 justify-center sm:justify-start">
                        {logoUrl && (
                            <img
                                src={logoUrl}
                                alt={brandName}
                                className="h-9 w-auto max-w-[130px] object-contain rounded brightness-110 shrink-0"
                            />
                        )}
                        <div className="text-left">
                            <span style={{ fontFamily: tokens.fontHeading }} className="text-lg sm:text-xl font-bold block mb-0.5">
                                {brandName}
                            </span>
                            <p className="opacity-75">
                                {[project.city, project.category].filter(Boolean).join(' · ')}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-5 opacity-85">
                        {hasMultiPageNav ? (
                            navPages.map((np) =>
                                onNavigatePage ? (
                                    <button
                                        key={np.slug}
                                        type="button"
                                        onClick={() => onNavigatePage(np.slug)}
                                        className="transition-opacity hover:opacity-100 hover:underline"
                                    >
                                        {np.title}
                                    </button>
                                ) : (
                                    <Link key={np.slug} href={np.url} className="transition-opacity hover:opacity-100 hover:underline">
                                        {np.title}
                                    </Link>
                                )
                            )
                        ) : (
                            <>
                                <a href="#story" className="transition-opacity hover:opacity-100 hover:underline">Story</a>
                                {(productShowcase?.categories || activeSections.includes('Product Showcase')) && (
                                    <a href="#products" className="transition-opacity hover:opacity-100 hover:underline">Specialties</a>
                                )}
                                {branches.length > 0 && <a href="#branches" className="transition-opacity hover:opacity-100 hover:underline">Branches</a>}
                                {galleryItems.length > 0 && <a href="#gallery" className="transition-opacity hover:opacity-100 hover:underline">Gallery</a>}
                                {faqs.length > 0 && <a href="#faqs" className="transition-opacity hover:opacity-100 hover:underline">FAQs</a>}
                                <a href="#contact" className="transition-opacity hover:opacity-100 hover:underline">Contact</a>
                            </>
                        )}
                    </div>

                    <div className={`${isMobile ? 'text-center' : 'text-center md:text-right'} opacity-75 space-y-1`}>
                        <p>© {new Date().getFullYear()} {brandName}. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
