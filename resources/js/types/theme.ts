export type PrimaryWebsiteThemeId =
    | 'elegant-premium'
    | 'modern-minimal'
    | 'warm-classic'
    | 'bold-contemporary'
    | 'editorial-botanical'
    | 'industrial-precision'
    | 'tech-clean';
export type WebsiteThemeId = PrimaryWebsiteThemeId | 'midnight' | 'midnight-pro';

export type HeroVariant =
    | 'split-editorial'
    | 'full-bleed-overlay'
    | 'centered-typographic'
    | 'showcase-frame'
    | 'minimal-b2b';

export type OfferingsVariant =
    | 'menu-grid'
    | 'capability-rows'
    | 'editorial-cards'
    | 'spec-table';

export type StoryVariant =
    | 'founder-split'
    | 'timeline-stats'
    | 'editorial-pullquote';

export type GalleryVariant =
    | 'bento-masonry'
    | 'filmstrip'
    | 'clean-grid';

export type CtaStyle = 'solid' | 'pill' | 'sharp' | 'ghost';

/* ---------------------------------------------------------------- */
/*  Layout & composition primitives                                 */
/* ---------------------------------------------------------------- */

export type ContainerWidth = 'constrained' | 'wide' | 'full-bleed';
export type SectionSpacing = 'compact' | 'normal' | 'spacious' | 'generous';

export type HeadingScale = 'moderate' | 'large' | 'monumental';
export type BodyScale = 'compact' | 'normal' | 'relaxed';
export type TypographyHierarchy = 'editorial' | 'technical' | 'minimal' | 'classic';

export type HeroAspectRatio = '16:9' | '3:2' | '4:3' | '2:1' | 'full';
export type ImageCrop = 'center' | 'top' | 'bottom';
export type GalleryAspectRatio = '4:3' | '3:2' | '1:1' | '16:9';
export type ProductAspectRatio = '4:3' | '1:1' | '3:4';

export type SectionLayout = 'split' | 'stacked' | 'asymmetric' | 'full-bleed' | 'layered';
export type SectionAlignment = 'left' | 'center' | 'right';
export type SectionBackground = 'canvas' | 'surface' | 'alt' | 'none';
export type ImagePlacement = 'left' | 'right' | 'center' | 'full' | 'background';
export type ContentDensity = 'sparse' | 'normal' | 'dense';

export type AnimationEntrance = 'fade' | 'slide-up' | 'scale-up' | 'none';

export type NavType = 'standard' | 'minimal' | 'none';

export interface ImageTreatment {
    hero_aspect_ratio: HeroAspectRatio;
    hero_crop: ImageCrop;
    gallery_aspect_ratio: GalleryAspectRatio;
    product_aspect_ratio: ProductAspectRatio;
}

export interface TypographyConfig {
    heading_scale: HeadingScale;
    body_scale: BodyScale;
    hierarchy: TypographyHierarchy;
}

export interface ColorSystem {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    accent: string;
}

export interface SectionComposition {
    id: string;
    variant: string;
    layout: SectionLayout;
    column_proportion: string; // e.g. 'lg:col-span-7' or 'md:grid-cols-2'
    alignment: SectionAlignment;
    background: SectionBackground;
    image_placement: ImagePlacement;
    content_density: ContentDensity;
    animation: {
        entrance: AnimationEntrance;
        stagger: boolean;
        delay_ms: number;
    };
    emphasis: 'high' | 'medium' | 'low';
}

export interface MotionConfig {
    entrance_animation: 'fade-in' | 'slide-up' | 'scale-up' | 'none';
    scroll_reveal: boolean;
    stagger_children: boolean;
    hover_lift: boolean;
}

export interface InteractionConfig {
    nav_type: NavType;
    sticky_nav: boolean;
    gallery_lightbox: boolean;
    cta_style: CtaStyle;
}

export interface ResponsiveConfig {
    mobile_stack_images_first: boolean;
    tablet_columns: number;
}

/* ---------------------------------------------------------------- */
/*  Design Blueprint (expanded)                                     */
/* ---------------------------------------------------------------- */

export interface DesignBlueprint {
    concept: string;
    layout_style: string;
    recommended_theme: PrimaryWebsiteThemeId;

    // Legacy variant pins (retained for backward compatibility + editor)
    hero_variant: HeroVariant;
    offerings_variant: OfferingsVariant;
    story_variant: StoryVariant;
    gallery_variant: GalleryVariant;
    cta_strategy: {
        primary_label: string;
        primary_target: string;
        style: CtaStyle;
    };
    section_order: string[];

    // New composition layer
    container: {
        max_width: ContainerWidth;
        section_spacing: SectionSpacing;
    };
    typography: TypographyConfig;
    color_system: ColorSystem;
    image_treatment: ImageTreatment;
    sections: SectionComposition[];
    motion: MotionConfig;
    interaction: InteractionConfig;
    responsive: ResponsiveConfig;
}

export const DEFAULT_DESIGN_BLUEPRINT: DesignBlueprint = {
    concept: 'Editorial Grounded Business Presence',
    layout_style: 'editorial-classic',
    recommended_theme: 'elegant-premium',
    hero_variant: 'split-editorial',
    offerings_variant: 'editorial-cards',
    story_variant: 'founder-split',
    gallery_variant: 'clean-grid',
    cta_strategy: {
        primary_label: 'Contact Us',
        primary_target: '#contact',
        style: 'solid',
    },
    section_order: [],
    container: {
        max_width: 'wide',
        section_spacing: 'normal',
    },
    typography: {
        heading_scale: 'moderate',
        body_scale: 'normal',
        hierarchy: 'classic',
    },
    color_system: {
        primary: '#111827',
        secondary: '#374151',
        background: '#FFFFFF',
        surface: '#F9FAFB',
        accent: '#2563EB',
    },
    image_treatment: {
        hero_aspect_ratio: '3:2',
        hero_crop: 'center',
        gallery_aspect_ratio: '4:3',
        product_aspect_ratio: '4:3',
    },
    sections: [],
    motion: {
        entrance_animation: 'fade-in',
        scroll_reveal: true,
        stagger_children: true,
        hover_lift: true,
    },
    interaction: {
        nav_type: 'standard',
        sticky_nav: true,
        gallery_lightbox: true,
        cta_style: 'solid',
    },
    responsive: {
        mobile_stack_images_first: true,
        tablet_columns: 2,
    },
};

export interface ThemeTokens {
    id: WebsiteThemeId;
    name: string;
    tagline: string;
    description: string;
    fontHeading: string;
    fontBody: string;
    fontCategory: 'serif' | 'sans' | 'display';

    // Color Palette
    bgCanvas: string;
    bgSurface: string;
    bgElevated: string;
    bgAlt: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    accentPrimary: string;
    accentHover: string;
    accentText: string;
    accentSoft: string;
    borderSubtle: string;
    borderAccent: string;

    // Component Styles
    radiusCard: string;
    radiusButton: string;
    shadowCard: string;
    shadowElevated: string;
    badgeClass: string;
    buttonPrimaryClass: string;
    buttonSecondaryClass: string;
    cardClass: string;
    navClass: string;
    footerClass: string;
}

export const WEBSITE_THEMES: Record<WebsiteThemeId, ThemeTokens> = {
    'elegant-premium': {
        id: 'elegant-premium',
        name: 'Noble Reserve',
        tagline: 'Timeless Luxury & Editorial Grace',
        description: 'Warm alabaster canvas, porcelain surfaces, burnished bronze accents, and distinguished serif typography. Ideal for boutique hotels, fine dining, and heritage establishments.',
        fontHeading: "'DM Serif Display', Georgia, serif",
        fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
        fontCategory: 'serif',

        bgCanvas: '#FAF8F5',
        bgSurface: '#FFFFFF',
        bgElevated: '#FFFFFF',
        bgAlt: '#F4EFEA',
        textPrimary: '#1C1917',
        textSecondary: '#44403C',
        textMuted: '#78716C',
        accentPrimary: '#8B6F47',
        accentHover: '#705735',
        accentText: '#FFFFFF',
        accentSoft: '#F5EFEB',
        borderSubtle: '#E7E5E4',
        borderAccent: '#D4C4B5',

        radiusCard: 'rounded-xl',
        radiusButton: 'rounded-full',
        shadowCard: 'shadow-[0_4px_20px_-4px_rgba(28,25,23,0.06)]',
        shadowElevated: 'shadow-[0_12px_32px_-8px_rgba(28,25,23,0.12)]',
        badgeClass: 'bg-[#F5EFEB] text-[#705735] border border-[#D4C4B5]',
        buttonPrimaryClass: 'bg-[#8B6F47] hover:bg-[#705735] text-white shadow-sm font-semibold tracking-wide',
        buttonSecondaryClass: 'bg-white hover:bg-[#F5EFEB] text-[#1C1917] border border-[#D4C4B5] font-medium',
        cardClass: 'bg-white border border-[#E7E5E4] shadow-[0_4px_20px_-4px_rgba(28,25,23,0.06)]',
        navClass: 'bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#E7E5E4]',
        footerClass: 'bg-[#1C1917] text-[#D6D3D1] border-t border-[#292524]',
    },

    'modern-minimal': {
        id: 'modern-minimal',
        name: 'Atelier Mono',
        tagline: 'Architectural Precision & Clean High Contrast',
        description: 'Crisp cool-slate background, pure white cards, bold midnight slate tones, and razor-sharp typographic hierarchy. Ideal for urban hotels, agencies, and tech-forward businesses.',
        fontHeading: "'Inter', -apple-system, sans-serif",
        fontBody: "'Inter', -apple-system, sans-serif",
        fontCategory: 'sans',

        bgCanvas: '#F8FAFC',
        bgSurface: '#FFFFFF',
        bgElevated: '#FFFFFF',
        bgAlt: '#F1F5F9',
        textPrimary: '#0F172A',
        textSecondary: '#334155',
        textMuted: '#64748B',
        accentPrimary: '#0F172A',
        accentHover: '#1E293B',
        accentText: '#FFFFFF',
        accentSoft: '#F1F5F9',
        borderSubtle: '#E2E8F0',
        borderAccent: '#CBD5E1',

        radiusCard: 'rounded-lg',
        radiusButton: 'rounded-md',
        shadowCard: 'shadow-[0_1px_3px_0_rgba(0,0,0,0.05),0_1px_2px_0_rgba(0,0,0,0.03)]',
        shadowElevated: 'shadow-[0_10px_15px_-3px_rgba(0,0,0,0.08)]',
        badgeClass: 'bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0] font-mono text-[11px]',
        buttonPrimaryClass: 'bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium shadow-sm',
        buttonSecondaryClass: 'bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-300 font-medium',
        cardClass: 'bg-white border border-[#E2E8F0] shadow-sm hover:border-slate-300 transition-all',
        navClass: 'bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]',
        footerClass: 'bg-[#0F172A] text-slate-300 border-t border-slate-800',
    },

    'warm-classic': {
        id: 'warm-classic',
        name: 'Heritage Hearth',
        tagline: 'Grounded Hospitality & Earthy Warmth',
        description: 'Warm cream canvas, welcoming rounded corners, spiced terracotta accents, and comforting serif headings. Ideal for homestays, bistros, bakeries, and regional lodging.',
        fontHeading: "'Playfair Display', Georgia, serif",
        fontBody: "'Outfit', 'Plus Jakarta Sans', sans-serif",
        fontCategory: 'serif',

        bgCanvas: '#FDFBF7',
        bgSurface: '#FFFDF9',
        bgElevated: '#FFFFFF',
        bgAlt: '#F5EFE6',
        textPrimary: '#292524',
        textSecondary: '#57534E',
        textMuted: '#8D847B',
        accentPrimary: '#B45309',
        accentHover: '#92400E',
        accentText: '#FFFFFF',
        accentSoft: '#FEF3C7',
        borderSubtle: '#EFE9DF',
        borderAccent: '#E2D6C5',

        radiusCard: 'rounded-2xl',
        radiusButton: 'rounded-xl',
        shadowCard: 'shadow-[0_4px_16px_rgba(180,83,9,0.05)]',
        shadowElevated: 'shadow-[0_12px_28px_rgba(180,83,9,0.1)]',
        badgeClass: 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] font-semibold',
        buttonPrimaryClass: 'bg-[#B45309] hover:bg-[#92400E] text-white shadow-md font-semibold',
        buttonSecondaryClass: 'bg-[#FFFDF9] hover:bg-[#F5EFE6] text-[#292524] border border-[#E2D6C5] font-medium',
        cardClass: 'bg-[#FFFDF9] border border-[#EFE9DF] shadow-[0_4px_16px_rgba(180,83,9,0.05)]',
        navClass: 'bg-[#FDFBF7]/90 backdrop-blur-md border-b border-[#EFE9DF]',
        footerClass: 'bg-[#292524] text-[#D6D3D1] border-t border-[#3C3634]',
    },

    'bold-contemporary': {
        id: 'bold-contemporary',
        name: 'Obsidian Midnight',
        tagline: 'Cinematic Noir & Radiant Gold',
        description: 'Immersive deep graphite canvas, layered dark surfaces, champagne gold highlights, and luminous typography. Ideal for boutique lounges, upscale nightlife, modern resorts, and design studios.',
        fontHeading: "'Cinzel', 'DM Serif Display', Georgia, serif",
        fontBody: "'Plus Jakarta Sans', sans-serif",
        fontCategory: 'display',

        bgCanvas: '#0F1115',
        bgSurface: '#181B22',
        bgElevated: '#222631',
        bgAlt: '#14171E',
        textPrimary: '#F8FAFC',
        textSecondary: '#CBD5E1',
        textMuted: '#94A3B8',
        accentPrimary: '#E2B357',
        accentHover: '#F0C775',
        accentText: '#0F1115',
        accentSoft: '#2A271B',
        borderSubtle: '#2E3442',
        borderAccent: '#4B5569',

        radiusCard: 'rounded-xl',
        radiusButton: 'rounded-lg',
        shadowCard: 'shadow-[0_8px_24px_rgba(0,0,0,0.4)]',
        shadowElevated: 'shadow-[0_16px_40px_rgba(0,0,0,0.6)]',
        badgeClass: 'bg-[#2A271B] text-[#F3C766] border border-[#E2B357]/30 font-semibold',
        buttonPrimaryClass: 'bg-[#E2B357] hover:bg-[#F0C775] text-[#0F1115] font-bold shadow-md tracking-wide',
        buttonSecondaryClass: 'bg-[#181B22] hover:bg-[#222631] text-[#F8FAFC] border border-[#2E3442] font-medium',
        cardClass: 'bg-[#181B22] border border-[#2E3442] shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:border-[#E2B357]/40 transition-all',
        navClass: 'bg-[#0F1115]/90 backdrop-blur-md border-b border-[#2E3442]',
        footerClass: 'bg-[#090A0D] text-slate-400 border-t border-[#1C2029]',
    },
    'midnight': {
        id: 'midnight',
        name: 'Obsidian Midnight',
        tagline: 'Cinematic Noir & Radiant Gold',
        description: 'Immersive deep graphite canvas, layered dark surfaces, champagne gold highlights, and luminous typography. Ideal for boutique lounges, upscale nightlife, modern resorts, and design studios.',
        fontHeading: "'Cinzel', 'DM Serif Display', Georgia, serif",
        fontBody: "'Plus Jakarta Sans', sans-serif",
        fontCategory: 'display',

        bgCanvas: '#0F1115',
        bgSurface: '#181B22',
        bgElevated: '#222631',
        bgAlt: '#14171E',
        textPrimary: '#F8FAFC',
        textSecondary: '#CBD5E1',
        textMuted: '#94A3B8',
        accentPrimary: '#E2B357',
        accentHover: '#F0C775',
        accentText: '#0F1115',
        accentSoft: '#2A271B',
        borderSubtle: '#2E3442',
        borderAccent: '#4B5569',

        radiusCard: 'rounded-xl',
        radiusButton: 'rounded-lg',
        shadowCard: 'shadow-[0_8px_24px_rgba(0,0,0,0.4)]',
        shadowElevated: 'shadow-[0_16px_40px_rgba(0,0,0,0.6)]',
        badgeClass: 'bg-[#2A271B] text-[#F3C766] border border-[#E2B357]/30 font-semibold',
        buttonPrimaryClass: 'bg-[#E2B357] hover:bg-[#F0C775] text-[#0F1115] font-bold shadow-md tracking-wide',
        buttonSecondaryClass: 'bg-[#181B22] hover:bg-[#222631] text-[#F8FAFC] border border-[#2E3442] font-medium',
        cardClass: 'bg-[#181B22] border border-[#2E3442] shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:border-[#E2B357]/40 transition-all',
        navClass: 'bg-[#0F1115]/90 backdrop-blur-md border-b border-[#2E3442]',
        footerClass: 'bg-[#090A0D] text-slate-400 border-t border-[#1C2029]',
    },
    'midnight-pro': {
        id: 'midnight-pro',
        name: 'Obsidian Midnight',
        tagline: 'Cinematic Noir & Radiant Gold',
        description: 'Immersive deep graphite canvas, layered dark surfaces, champagne gold highlights, and luminous typography. Ideal for boutique lounges, upscale nightlife, modern resorts, and design studios.',
        fontHeading: "'Cinzel', 'DM Serif Display', Georgia, serif",
        fontBody: "'Plus Jakarta Sans', sans-serif",
        fontCategory: 'display',

        bgCanvas: '#0F1115',
        bgSurface: '#181B22',
        bgElevated: '#222631',
        bgAlt: '#14171E',
        textPrimary: '#F8FAFC',
        textSecondary: '#CBD5E1',
        textMuted: '#94A3B8',
        accentPrimary: '#E2B357',
        accentHover: '#F0C775',
        accentText: '#0F1115',
        accentSoft: '#2A271B',
        borderSubtle: '#2E3442',
        borderAccent: '#4B5569',

        radiusCard: 'rounded-xl',
        radiusButton: 'rounded-lg',
        shadowCard: 'shadow-[0_8px_24px_rgba(0,0,0,0.4)]',
        shadowElevated: 'shadow-[0_16px_40px_rgba(0,0,0,0.6)]',
        badgeClass: 'bg-[#2A271B] text-[#F3C766] border border-[#E2B357]/30 font-semibold',
        buttonPrimaryClass: 'bg-[#E2B357] hover:bg-[#F0C775] text-[#0F1115] font-bold shadow-md tracking-wide',
        buttonSecondaryClass: 'bg-[#181B22] hover:bg-[#222631] text-[#F8FAFC] border border-[#2E3442] font-medium',
        cardClass: 'bg-[#181B22] border border-[#2E3442] shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:border-[#E2B357]/40 transition-all',
        navClass: 'bg-[#0F1115]/90 backdrop-blur-md border-b border-[#2E3442]',
        footerClass: 'bg-[#090A0D] text-slate-400 border-t border-[#1C2029]',
    },

    'editorial-botanical': {
        id: 'editorial-botanical',
        name: 'Botanical Atelier',
        tagline: 'Organic Sage & Tactile Craft',
        description: 'Soft linen canvas, deep forest-sage accents, and refined serif headings. Ideal for artisan bakeries, florists, wellness studios, and organic retail.',
        fontHeading: "'Playfair Display', Georgia, serif",
        fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
        fontCategory: 'serif',

        bgCanvas: '#F6F7F4',
        bgSurface: '#FFFFFF',
        bgElevated: '#FFFFFF',
        bgAlt: '#ECEFE9',
        textPrimary: '#1A241E',
        textSecondary: '#435147',
        textMuted: '#728075',
        accentPrimary: '#2D5A3F',
        accentHover: '#21442F',
        accentText: '#FFFFFF',
        accentSoft: '#E5EFE8',
        borderSubtle: '#DDE3DC',
        borderAccent: '#B8C9BC',

        radiusCard: 'rounded-xl',
        radiusButton: 'rounded-full',
        shadowCard: 'shadow-[0_4px_20px_-4px_rgba(26,36,30,0.06)]',
        shadowElevated: 'shadow-[0_12px_32px_-8px_rgba(26,36,30,0.12)]',
        badgeClass: 'bg-[#E5EFE8] text-[#21442F] border border-[#B8C9BC] font-medium',
        buttonPrimaryClass: 'bg-[#2D5A3F] hover:bg-[#21442F] text-white font-semibold shadow-sm',
        buttonSecondaryClass: 'bg-white hover:bg-[#E5EFE8] text-[#1A241E] border border-[#B8C9BC] font-medium',
        cardClass: 'bg-white border border-[#DDE3DC] shadow-[0_4px_20px_-4px_rgba(26,36,30,0.05)]',
        navClass: 'bg-[#F6F7F4]/92 backdrop-blur-md border-b border-[#DDE3DC]',
        footerClass: 'bg-[#1A241E] text-[#D4DDD6] border-t border-[#28352D]',
    },

    'industrial-precision': {
        id: 'industrial-precision',
        name: 'Forge & Steel',
        tagline: 'Industrial Authority & Technical Credibility',
        description: 'Structured cool-grey surfaces, deep slate typography, and high-visibility safety-amber accents. Ideal for manufacturers, engineering firms, logistics, and B2B suppliers.',
        fontHeading: "'Inter', -apple-system, sans-serif",
        fontBody: "'Inter', -apple-system, sans-serif",
        fontCategory: 'sans',

        bgCanvas: '#F1F3F5',
        bgSurface: '#FFFFFF',
        bgElevated: '#F8F9FA',
        bgAlt: '#E9ECEF',
        textPrimary: '#111827',
        textSecondary: '#374151',
        textMuted: '#6B7280',
        accentPrimary: '#C2410C',
        accentHover: '#9A3412',
        accentText: '#FFFFFF',
        accentSoft: '#FFEDD5',
        borderSubtle: '#D1D5DB',
        borderAccent: '#9CA3AF',

        radiusCard: 'rounded-md',
        radiusButton: 'rounded',
        shadowCard: 'shadow-[0_1px_2px_rgba(17,24,39,0.06)]',
        shadowElevated: 'shadow-[0_8px_20px_rgba(17,24,39,0.1)]',
        badgeClass: 'bg-[#FFEDD5] text-[#9A3412] border border-[#FDBA74] font-mono text-[11px] uppercase tracking-wider',
        buttonPrimaryClass: 'bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold tracking-wide',
        buttonSecondaryClass: 'bg-white hover:bg-[#F8F9FA] text-[#111827] border border-[#9CA3AF] font-medium',
        cardClass: 'bg-white border border-[#D1D5DB] shadow-[0_1px_2px_rgba(17,24,39,0.05)]',
        navClass: 'bg-white/95 backdrop-blur-md border-b border-[#D1D5DB]',
        footerClass: 'bg-[#111827] text-gray-300 border-t border-gray-800',
    },

    'tech-clean': {
        id: 'tech-clean',
        name: 'Venture Grid',
        tagline: 'Modern Product Clarity & Crisp Contrast',
        description: 'Pure white surfaces, cool slate-blue accents, and geometric sans-serif typography. Ideal for software startups, SaaS platforms, digital agencies, and tech consultancies.',
        fontHeading: "'Plus Jakarta Sans', system-ui, sans-serif",
        fontBody: "'Inter', system-ui, sans-serif",
        fontCategory: 'sans',

        bgCanvas: '#FFFFFF',
        bgSurface: '#F8FAFC',
        bgElevated: '#FFFFFF',
        bgAlt: '#F1F5F9',
        textPrimary: '#090D16',
        textSecondary: '#475569',
        textMuted: '#64748B',
        accentPrimary: '#2563EB',
        accentHover: '#1D4ED8',
        accentText: '#FFFFFF',
        accentSoft: '#EFF6FF',
        borderSubtle: '#E2E8F0',
        borderAccent: '#BFDBFE',

        radiusCard: 'rounded-xl',
        radiusButton: 'rounded-lg',
        shadowCard: 'shadow-[0_2px_10px_-2px_rgba(15,23,42,0.05)]',
        shadowElevated: 'shadow-[0_14px_30px_-6px_rgba(37,99,235,0.12)]',
        badgeClass: 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-medium',
        buttonPrimaryClass: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold shadow-sm',
        buttonSecondaryClass: 'bg-white hover:bg-[#F8FAFC] text-[#090D16] border border-[#E2E8F0] font-medium',
        cardClass: 'bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#BFDBFE] transition-all',
        navClass: 'bg-white/90 backdrop-blur-md border-b border-[#E2E8F0]',
        footerClass: 'bg-[#090D16] text-slate-300 border-t border-slate-800',
    },
};

export function normalizeThemeId(themeId?: string | null): WebsiteThemeId {
    if (!themeId) return 'elegant-premium';
    const clean = themeId.toLowerCase().trim();
    if (clean === 'midnight' || clean === 'midnight-pro' || clean === 'bold-contemporary' || clean === 'obsidian' || clean === 'dark') {
        return 'bold-contemporary';
    }
    if (clean === 'modern-minimal' || clean === 'modern' || clean === 'minimal') {
        return 'modern-minimal';
    }
    if (clean === 'warm-classic' || clean === 'warm' || clean === 'classic') {
        return 'warm-classic';
    }
    if (clean === 'elegant-premium' || clean === 'elegant' || clean === 'premium') {
        return 'elegant-premium';
    }
    if (clean === 'editorial-botanical' || clean === 'botanical' || clean === 'organic') {
        return 'editorial-botanical';
    }
    if (clean === 'industrial-precision' || clean === 'industrial' || clean === 'manufacturing') {
        return 'industrial-precision';
    }
    if (clean === 'tech-clean' || clean === 'tech' || clean === 'saas' || clean === 'startup') {
        return 'tech-clean';
    }
    if (clean in WEBSITE_THEMES) {
        return clean as WebsiteThemeId;
    }
    return 'elegant-premium';
}

export function getThemeTokens(themeId?: string | null): ThemeTokens {
    const normalized = normalizeThemeId(themeId);
    return WEBSITE_THEMES[normalized] || WEBSITE_THEMES['elegant-premium'];
}

const containerWidths: ContainerWidth[] = ['constrained', 'wide', 'full-bleed'];
const sectionSpacings: SectionSpacing[] = ['compact', 'normal', 'spacious', 'generous'];
const headingScales: HeadingScale[] = ['moderate', 'large', 'monumental'];
const bodyScales: BodyScale[] = ['compact', 'normal', 'relaxed'];
const typographyHierarchies: TypographyHierarchy[] = ['editorial', 'technical', 'minimal', 'classic'];
const heroAspectRatios: HeroAspectRatio[] = ['16:9', '3:2', '4:3', '2:1', 'full'];
const imageCrops: ImageCrop[] = ['center', 'top', 'bottom'];
const galleryAspectRatios: GalleryAspectRatio[] = ['4:3', '3:2', '1:1', '16:9'];
const productAspectRatios: ProductAspectRatio[] = ['4:3', '1:1', '3:4'];
const sectionLayouts: SectionLayout[] = ['split', 'stacked', 'asymmetric', 'full-bleed', 'layered'];
const sectionAlignments: SectionAlignment[] = ['left', 'center', 'right'];
const sectionBackgrounds: SectionBackground[] = ['canvas', 'surface', 'alt', 'none'];
const imagePlacements: ImagePlacement[] = ['left', 'right', 'center', 'full', 'background'];
const contentDensities: ContentDensity[] = ['sparse', 'normal', 'dense'];
const animationEntrances: AnimationEntrance[] = ['fade', 'slide-up', 'scale-up', 'none'];
const navTypes: NavType[] = ['standard', 'minimal', 'none'];
const entranceAnimations: ('fade-in' | 'slide-up' | 'scale-up' | 'none')[] = ['fade-in', 'slide-up', 'scale-up', 'none'];

function coerceEnum<T extends string>(value: unknown, allowed: T[], fallback: T): T {
    return allowed.includes(value as T) ? (value as T) : fallback;
}

function coerceSectionComposition(raw: unknown): SectionComposition {
    const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    return {
        id: typeof r.id === 'string' && r.id.trim() ? String(r.id) : 'section',
        variant: typeof r.variant === 'string' && r.variant.trim() ? String(r.variant) : 'default',
        layout: coerceEnum(r.layout, sectionLayouts, 'split'),
        column_proportion: typeof r.column_proportion === 'string' && r.column_proportion.trim()
            ? String(r.column_proportion)
            : 'lg:col-span-8',
        alignment: coerceEnum(r.alignment, sectionAlignments, 'left'),
        background: coerceEnum(r.background, sectionBackgrounds, 'canvas'),
        image_placement: coerceEnum(r.image_placement, imagePlacements, 'center'),
        content_density: coerceEnum(r.content_density, contentDensities, 'normal'),
        animation: {
            entrance: coerceEnum((r.animation && typeof r.animation === 'object' ? (r.animation as Record<string, unknown>).entrance : undefined), animationEntrances, 'fade'),
            stagger: typeof (r.animation && typeof r.animation === 'object' ? (r.animation as Record<string, unknown>).stagger : undefined) === 'boolean'
                ? Boolean((r.animation as Record<string, unknown>).stagger)
                : true,
            delay_ms: typeof (r.animation && typeof r.animation === 'object' ? (r.animation as Record<string, unknown>).delay_ms : undefined) === 'number'
                ? Math.max(0, Math.min(1200, Number((r.animation as Record<string, unknown>).delay_ms)))
                : 80,
        },
        emphasis: coerceEnum(r.emphasis, ['high', 'medium', 'low'] as const, 'medium'),
    };
}

export function normalizeBlueprint(raw?: Partial<DesignBlueprint> | null): DesignBlueprint {
    if (!raw || typeof raw !== 'object') {
        return { ...DEFAULT_DESIGN_BLUEPRINT };
    }

    const heroVariants: HeroVariant[] = ['split-editorial', 'full-bleed-overlay', 'centered-typographic', 'showcase-frame', 'minimal-b2b'];
    const offeringsVariants: OfferingsVariant[] = ['menu-grid', 'capability-rows', 'editorial-cards', 'spec-table'];
    const storyVariants: StoryVariant[] = ['founder-split', 'timeline-stats', 'editorial-pullquote'];
    const galleryVariants: GalleryVariant[] = ['bento-masonry', 'filmstrip', 'clean-grid'];
    const ctaStyles: CtaStyle[] = ['solid', 'pill', 'sharp', 'ghost'];

    const rawSections = Array.isArray(raw.sections) ? raw.sections : [];
    const sections: SectionComposition[] = rawSections.map(coerceSectionComposition);

    return {
        concept: typeof raw.concept === 'string' && raw.concept.trim() ? raw.concept.trim() : DEFAULT_DESIGN_BLUEPRINT.concept,
        layout_style: typeof raw.layout_style === 'string' && raw.layout_style.trim() ? raw.layout_style.trim() : DEFAULT_DESIGN_BLUEPRINT.layout_style,
        recommended_theme: normalizeThemeId(raw.recommended_theme) as PrimaryWebsiteThemeId,
        hero_variant: heroVariants.includes(raw.hero_variant as HeroVariant) ? (raw.hero_variant as HeroVariant) : DEFAULT_DESIGN_BLUEPRINT.hero_variant,
        offerings_variant: offeringsVariants.includes(raw.offerings_variant as OfferingsVariant) ? (raw.offerings_variant as OfferingsVariant) : DEFAULT_DESIGN_BLUEPRINT.offerings_variant,
        story_variant: storyVariants.includes(raw.story_variant as StoryVariant) ? (raw.story_variant as StoryVariant) : DEFAULT_DESIGN_BLUEPRINT.story_variant,
        gallery_variant: galleryVariants.includes(raw.gallery_variant as GalleryVariant) ? (raw.gallery_variant as GalleryVariant) : DEFAULT_DESIGN_BLUEPRINT.gallery_variant,
        cta_strategy: {
            primary_label: typeof raw.cta_strategy?.primary_label === 'string' && raw.cta_strategy.primary_label.trim()
                ? raw.cta_strategy.primary_label.trim()
                : DEFAULT_DESIGN_BLUEPRINT.cta_strategy.primary_label,
            primary_target: typeof raw.cta_strategy?.primary_target === 'string' && raw.cta_strategy.primary_target.trim()
                ? raw.cta_strategy.primary_target.trim()
                : DEFAULT_DESIGN_BLUEPRINT.cta_strategy.primary_target,
            style: ctaStyles.includes(raw.cta_strategy?.style as CtaStyle)
                ? (raw.cta_strategy!.style as CtaStyle)
                : DEFAULT_DESIGN_BLUEPRINT.cta_strategy.style,
        },
        section_order: Array.isArray(raw.section_order) ? raw.section_order.filter((s): s is string => typeof s === 'string' && s.trim() !== '') : [],
        container: {
            max_width: coerceEnum(raw.container?.max_width, containerWidths, DEFAULT_DESIGN_BLUEPRINT.container.max_width),
            section_spacing: coerceEnum(raw.container?.section_spacing, sectionSpacings, DEFAULT_DESIGN_BLUEPRINT.container.section_spacing),
        },
        typography: {
            heading_scale: coerceEnum(raw.typography?.heading_scale, headingScales, DEFAULT_DESIGN_BLUEPRINT.typography.heading_scale),
            body_scale: coerceEnum(raw.typography?.body_scale, bodyScales, DEFAULT_DESIGN_BLUEPRINT.typography.body_scale),
            hierarchy: coerceEnum(raw.typography?.hierarchy, typographyHierarchies, DEFAULT_DESIGN_BLUEPRINT.typography.hierarchy),
        },
        color_system: {
            primary: typeof raw.color_system?.primary === 'string' && /^#[0-9A-Fa-f]{3,8}$/.test(String(raw.color_system.primary))
                ? String(raw.color_system.primary)
                : DEFAULT_DESIGN_BLUEPRINT.color_system.primary,
            secondary: typeof raw.color_system?.secondary === 'string' && /^#[0-9A-Fa-f]{3,8}$/.test(String(raw.color_system.secondary))
                ? String(raw.color_system.secondary)
                : DEFAULT_DESIGN_BLUEPRINT.color_system.secondary,
            background: typeof raw.color_system?.background === 'string' && /^#[0-9A-Fa-f]{3,8}$/.test(String(raw.color_system.background))
                ? String(raw.color_system.background)
                : DEFAULT_DESIGN_BLUEPRINT.color_system.background,
            surface: typeof raw.color_system?.surface === 'string' && /^#[0-9A-Fa-f]{3,8}$/.test(String(raw.color_system.surface))
                ? String(raw.color_system.surface)
                : DEFAULT_DESIGN_BLUEPRINT.color_system.surface,
            accent: typeof raw.color_system?.accent === 'string' && /^#[0-9A-Fa-f]{3,8}$/.test(String(raw.color_system.accent))
                ? String(raw.color_system.accent)
                : DEFAULT_DESIGN_BLUEPRINT.color_system.accent,
        },
        image_treatment: {
            hero_aspect_ratio: coerceEnum(raw.image_treatment?.hero_aspect_ratio, heroAspectRatios, DEFAULT_DESIGN_BLUEPRINT.image_treatment.hero_aspect_ratio),
            hero_crop: coerceEnum(raw.image_treatment?.hero_crop, imageCrops, DEFAULT_DESIGN_BLUEPRINT.image_treatment.hero_crop),
            gallery_aspect_ratio: coerceEnum(raw.image_treatment?.gallery_aspect_ratio, galleryAspectRatios, DEFAULT_DESIGN_BLUEPRINT.image_treatment.gallery_aspect_ratio),
            product_aspect_ratio: coerceEnum(raw.image_treatment?.product_aspect_ratio, productAspectRatios, DEFAULT_DESIGN_BLUEPRINT.image_treatment.product_aspect_ratio),
        },
        sections,
        motion: {
            entrance_animation: coerceEnum(raw.motion?.entrance_animation, entranceAnimations, DEFAULT_DESIGN_BLUEPRINT.motion.entrance_animation),
            scroll_reveal: typeof raw.motion?.scroll_reveal === 'boolean' ? raw.motion.scroll_reveal : DEFAULT_DESIGN_BLUEPRINT.motion.scroll_reveal,
            stagger_children: typeof raw.motion?.stagger_children === 'boolean' ? raw.motion.stagger_children : DEFAULT_DESIGN_BLUEPRINT.motion.stagger_children,
            hover_lift: typeof raw.motion?.hover_lift === 'boolean' ? raw.motion.hover_lift : DEFAULT_DESIGN_BLUEPRINT.motion.hover_lift,
        },
        interaction: {
            nav_type: coerceEnum(raw.interaction?.nav_type, navTypes, DEFAULT_DESIGN_BLUEPRINT.interaction.nav_type),
            sticky_nav: typeof raw.interaction?.sticky_nav === 'boolean' ? raw.interaction.sticky_nav : DEFAULT_DESIGN_BLUEPRINT.interaction.sticky_nav,
            gallery_lightbox: typeof raw.interaction?.gallery_lightbox === 'boolean' ? raw.interaction.gallery_lightbox : DEFAULT_DESIGN_BLUEPRINT.interaction.gallery_lightbox,
            cta_style: ctaStyles.includes(raw.interaction?.cta_style as CtaStyle)
                ? (raw.interaction!.cta_style as CtaStyle)
                : DEFAULT_DESIGN_BLUEPRINT.interaction.cta_style,
        },
        responsive: {
            mobile_stack_images_first: typeof raw.responsive?.mobile_stack_images_first === 'boolean'
                ? raw.responsive.mobile_stack_images_first
                : DEFAULT_DESIGN_BLUEPRINT.responsive.mobile_stack_images_first,
            tablet_columns: typeof raw.responsive?.tablet_columns === 'number'
                ? Math.max(1, Math.min(4, raw.responsive.tablet_columns))
                : DEFAULT_DESIGN_BLUEPRINT.responsive.tablet_columns,
        },
    };
}
