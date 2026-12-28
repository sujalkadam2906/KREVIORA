import {
    SectionStyleConfig,
    SitePageConfig,
} from '@/Components/PublicSiteView';
import { DesignBlueprint, WebsiteThemeId } from '@/types/theme';

export type { SectionStyleConfig, SitePageConfig };

export interface ImageAsset {
    id: number;
    file_name: string;
    title?: string;
    url: string;
    category?: string;
    sub_category?: string | null;
    quality_score?: number;
    page?: number | null;
    width?: number | null;
    height?: number | null;
    caption?: string;
    is_pdf_embedded?: boolean;
}

export interface OfferingItem {
    title: string;
    desc: string;
    badge?: string;
    features?: string[];
    image?: string | null;
    [key: string]: any;
}

export interface AmenityItem {
    name: string;
    icon?: string;
    desc: string;
    [key: string]: any;
}

export interface FaqItem {
    q: string;
    a: string;
    [key: string]: any;
}

export interface QualityCheck {
    id: string;
    label: string;
    passed: boolean;
    detail: string;
    auto_fixable?: boolean;
}

export interface QualityReport {
    status: 'ready' | 'needs_attention';
    checks_passed: number;
    checks_total: number;
    checks: QualityCheck[];
    duplicate_image_urls: string[];
    empty_sections: string[];
}

export interface AssetInventorySummary {
    duplicate_detection_method: string;
    perceptual_dedupe_enabled: boolean;
    total_assets: number;
    exact_duplicate_count: number;
    low_quality_or_unusable_count: number;
    items: Array<{
        asset_id: string;
        evidence_id: number;
        file_name: string;
        file_type: string;
        exact_duplicate: boolean;
        dimensions?: { width: number; height: number } | null;
        is_usable: boolean;
        section_suitability: string[];
    }>;
}

export interface EditorSnapshot {
    sections: string[];
    hiddenSections: string[];
    pages: SitePageConfig[];
    sectionStyles: Record<string, SectionStyleConfig>;
    blueprint: DesignBlueprint;
    activeTheme: WebsiteThemeId;
    headline: string;
    subheadline: string;
    heroBadge: string;
    heroImage: string | null;
    heroImagePos: 'center' | 'top' | 'bottom';
    heroImageFit: 'cover' | 'contain';
    cta: string;
    storyTitle: string;
    storyBody: string;
    offerings: OfferingItem[];
    amenities: AmenityItem[];
    gallery: ImageAsset[];
    policies: any;
    faqs: FaqItem[];
    locationTransit: any;
    operatingHours: string;
    address: string;
    phone: string;
    productShowcase: any;
}

export type EditorToolTab = 'sections' | 'media' | 'brand' | 'quality' | 'ai';
export type ViewportDevice = 'Desktop' | 'Tablet' | 'Mobile';

export const ADDABLE_SECTIONS = [
    'Hero',
    'Story',
    'Services',
    'Accommodations',
    'Menu & Specialties',
    'Product Showcase',
    'Amenities',
    'Gallery',
    'Location & Transit',
    'Policies',
    'FAQs',
    'Contact',
] as const;
