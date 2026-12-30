import { PrimaryWebsiteThemeId } from '@/types/theme';

export type OnboardingMode = 'hybrid' | 'upload_first' | 'guided_first';

export interface ProductItem {
    name: string;
    desc: string;
    price: string;
    category: string;
    is_specialty: boolean;
}

export interface SavedEvidence {
    id: number;
    name: string;
    type: string;
    size: number | null;
    status?: string;
    source_url?: string | null;
    has_text?: boolean;
    note?: string | null;
}

export interface UploadLimits {
    appMaxBytes: number;
    appMaxLabel: string;
    effectiveMaxBytes: number;
    effectiveMaxLabel: string;
    postMaxBytes: number;
    postMaxLabel: string;
    maxFiles: number;
    isRuntimeConstrained: boolean;
    allowedExtensions: string[];
}

export interface ProcessingWarning {
    source?: string;
    type?: string;
    message: string;
}

export interface CreateProjectPayload {
    id: number;
    name: string;
    city: string;
    category: string;
    address: string;
    phone: string;
    description: string;
    links: string[];
    status?: string;
    onboarding_mode?: OnboardingMode;
    profile_data?: Record<string, any> | null;
    theme_settings?: {
        theme?: string;
        spacing?: number;
    } | null;
}

export interface CreateProps {
    project?: CreateProjectPayload;
    existingFiles?: SavedEvidence[];
    uploadLimits?: UploadLimits;
    projectAllowance?: {
        allowed: boolean;
        reason?: string | null;
        limit?: number | null;
        used?: number;
        unlimited?: boolean;
    };
    isEditing?: boolean;
}

export const CANONICAL_THEME_IDS: PrimaryWebsiteThemeId[] = [
    'warm-classic',
    'elegant-premium',
    'modern-minimal',
    'editorial-botanical',
    'industrial-precision',
    'tech-clean',
    'bold-contemporary',
];

export const DEFAULT_UPLOAD_LIMITS: UploadLimits = {
    appMaxBytes: 10 * 1024 * 1024,
    appMaxLabel: '10 MB',
    effectiveMaxBytes: 10 * 1024 * 1024,
    effectiveMaxLabel: '10 MB',
    postMaxBytes: 10 * 1024 * 1024,
    postMaxLabel: '10 MB',
    maxFiles: 40,
    isRuntimeConstrained: false,
    allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
};

export function formatFileSize(bytes?: number | null): string {
    if (!bytes || bytes <= 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
