export type ProvenanceType = 'owner_confirmed' | 'uploaded_file' | 'external_research' | 'ai_inferred';

export interface FactItem {
    id: number;
    type: string;
    key: string;
    value: string;
    source: string;
    provenance?: ProvenanceType;
    status: string; // 'confirmed' | 'needs_review' | 'conflicting' | 'unverified' | 'rejected'
    confidence: number | null;
    conflict_with_id: number | null;
    conflict_explanation: string | null;
    user_confirmed: boolean;
    evidence_id?: number | null;
    updated_at?: string | null;
}

export interface EvidenceItem {
    id: number;
    file_name: string;
    file_type: string;
    file_size?: number | null;
    source_url: string | null;
    status: string;
    has_text: boolean;
    created_at?: string | null;
    note?: string | null;
    category?: string | null;
}

export interface AssetInventoryItem {
    asset_id: string;
    evidence_id: number;
    file_name: string;
    file_type: string;
    mime_type?: string | null;
    file_size?: number | null;
    sha256?: string | null;
    exact_duplicate: boolean;
    duplicate_method: string;
    dimensions?: { width: number; height: number } | null;
    quality_score?: number | null;
    is_usable: boolean;
    status: string;
    classification: {
        category: string;
        sub_category?: string | null;
        label?: string | null;
        tags: string[];
    };
    source: {
        origin: string;
        parent_evidence_id?: number | null;
        page_number?: number | null;
    };
    section_suitability: string[];
    usage_history: string[];
}

export interface AssetInventory {
    duplicate_detection_method: string;
    perceptual_dedupe_enabled: boolean;
    total_assets: number;
    exact_duplicate_count: number;
    low_quality_or_unusable_count: number;
    items: AssetInventoryItem[];
}

export interface ResearchSourceItem {
    evidence_id: number;
    source_url: string | null;
    source_type: string;
    retrieved_at?: string | null;
    status: string;
    extracted_facts_count: number;
    conflict_count: number;
    reliability: string;
    verification_status: string;
    title: string;
}

export interface ResearchBoundary {
    live_search_enabled: boolean;
    provider_status: string;
    protection_policy: {
        ssrf_validation: boolean;
        redirect_validation: boolean;
        prompt_injection_envelope: boolean;
        never_overwrites_owner_confirmed: boolean;
    };
    sources: ResearchSourceItem[];
}

export const PROVENANCE_META: Record<ProvenanceType, { label: string; icon: string; classes: string }> = {
    owner_confirmed: {
        label: 'Owner provided',
        icon: 'person',
        classes: 'bg-app-elevated text-app-primary border-app-border',
    },
    uploaded_file: {
        label: 'Uploaded file',
        icon: 'upload_file',
        classes: 'bg-teal-tint text-teal-ink border-teal/30',
    },
    external_research: {
        label: 'External URL',
        icon: 'public',
        classes: 'bg-info-container text-on-info-container border-info/25',
    },
    ai_inferred: {
        label: 'Inferred / check',
        icon: 'auto_awesome',
        classes: 'bg-app-warning-bg text-app-warning border-app-warning/25',
    },
};

export function formatFactKeyLabel(key: string): string {
    return key
        .replace(/_/g, ' ')
        .replace(/^./, (c) => c.toUpperCase());
}
