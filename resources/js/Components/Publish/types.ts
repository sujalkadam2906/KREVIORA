import { SitePageConfig } from '@/Components/PublicSiteView';

export type { SitePageConfig };

export interface ReadinessCheck {
    id: string;
    label: string;
    passed: boolean;
    blocking: boolean;
    detail: string;
}

export interface ReadinessReport {
    can_publish: boolean;
    checks: ReadinessCheck[];
    passed_count: number;
    total_count: number;
    has_unpublished_changes: boolean;
    has_previous_snapshot: boolean;
    zero_conflicts: boolean;
    hours_approved: boolean;
    truth_verified: boolean;
    responsive_reviewed: boolean;
}

export interface DnsRecordInstruction {
    purpose: string;
    type: string;
    host: string;
    value: string;
    configured?: boolean;
}

export interface CustomDomainRecord {
    id: number;
    domain: string;
    verification_token: string;
    status: 'pending_verification' | 'verified' | 'failed';
    is_primary: boolean;
    ssl_status: string;
    dns_checked_at: string | null;
    verified_at: string | null;
    expires_at: string | null;
    last_error: string | null;
    records: DnsRecordInstruction[];
}

export interface ImageAssetOption {
    id: number;
    title: string;
    url: string;
    category?: string;
}

export interface PlatformConfig {
    public_base_domain: string | null;
    subdomain_routing_enabled: boolean;
    dns_cname_target: string | null;
    dns_a_record: string | null;
    custom_domain_ssl_managed: boolean;
}
