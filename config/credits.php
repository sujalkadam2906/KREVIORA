<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Metered AI Operation Costs (Server-Authoritative Integer Credits)
    |--------------------------------------------------------------------------
    | Development / launch hypothesis defaults. UI reads directly from this
    | configuration via Inertia props — never hardcode credit costs in React.
    */
    'operation_costs' => [
        'website_generation' => (int) env('KREVIORA_COST_WEBSITE_GENERATION', 10),
        'section_regeneration' => (int) env('KREVIORA_COST_SECTION_REGENERATION', 2),
        'fact_extraction' => (int) env('KREVIORA_COST_FACT_EXTRACTION', 3),
    ],

    /*
    |--------------------------------------------------------------------------
    | Credit & Subscription Policies
    |--------------------------------------------------------------------------
    */
    'reservation_ttl_minutes' => (int) env('KREVIORA_CREDIT_RESERVATION_TTL', 15),
    'grace_period_days' => (int) env('KREVIORA_BILLING_GRACE_DAYS', 7),
    'topup_expiry_months' => (int) env('KREVIORA_TOPUP_EXPIRY_MONTHS', 12),

    /*
    |--------------------------------------------------------------------------
    | Tax Display Policy (Explicit & Configurable)
    |--------------------------------------------------------------------------
    | Do NOT silently claim prices include GST until tax registration and
    | invoicing requirements are approved by the business owner.
    */
    'tax' => [
        'mode' => env('KREVIORA_TAX_MODE', 'excluded_pending_review'), // excluded_pending_review | exclusive | inclusive
        'rate_bps' => (int) env('KREVIORA_TAX_RATE_BPS', 0), // 1800 = 18.00%
        'label' => env('KREVIORA_TAX_LABEL', 'Taxes not yet configured (pending GST review)'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Proposed India-First Plan Catalogue (Configurable Hypothesis)
    |--------------------------------------------------------------------------
    | Monetary values are integer paise (INR). Annual = 10x monthly (2 months
    | effective discount, billed upfront). Not yet commercially/legally proven.
    */
    'plans' => [
        [
            'code' => 'free',
            'name' => 'Free Starter',
            'description' => 'Evaluate KREVIORA with a personal workspace, core website generation, visual editor, and one published site.',
            'billing_interval' => 'monthly',
            'price_paise' => 0,
            'annual_price_paise' => 0,
            'currency' => 'INR',
            'monthly_credits' => (int) env('KREVIORA_FREE_MONTHLY_CREDITS', 50),
            'project_limit' => (int) env('KREVIORA_FREE_PROJECT_LIMIT', 3),
            'published_site_limit' => 1,
            'custom_domain_limit' => 1,
            'seat_limit' => 1,
            'rollover_enabled' => false,
            'is_topup_eligible' => false,
            'tax_inclusive' => false,
            'is_active' => true,
            'is_purchasable' => true,
            'is_commercial_finalized' => false,
            'sort_order' => 1,
            'entitlements' => [
                'max_projects' => (int) env('KREVIORA_FREE_PROJECT_LIMIT', 3),
                'max_published_sites' => 1,
                'max_custom_domains' => 1,
                'max_workspaces' => 1,
                'max_team_members' => 1,
                'ai_generation_enabled' => true,
                'ai_fact_extraction_enabled' => true,
                'can_publish' => true,
                'can_use_custom_domain' => true,
                'can_use_advanced_editor' => true,
                'can_upload_documents' => true,
                'can_use_agency_workspace' => false,
                'can_buy_credit_packs' => false,
                'priority_processing' => false,
                'support_tier' => 'Self-serve & community',
            ],
        ],
        [
            'code' => 'pro',
            'name' => 'Individual Pro',
            'description' => 'For solo business owners, freelancers, and creators managing multiple client or business websites.',
            'billing_interval' => 'monthly',
            'price_paise' => 79900, // Proposed ₹799 / month
            'annual_price_paise' => 799000, // Proposed ₹7,990 / year (10x monthly)
            'currency' => 'INR',
            'monthly_credits' => 500,
            'project_limit' => 10,
            'published_site_limit' => 3,
            'custom_domain_limit' => 3,
            'seat_limit' => 1,
            'rollover_enabled' => false,
            'is_topup_eligible' => true,
            'tax_inclusive' => false,
            'is_active' => true,
            'is_purchasable' => true, // Test Mode Razorpay checkout when plan ID configured
            'is_commercial_finalized' => false,
            'sort_order' => 2,
            'entitlements' => [
                'max_projects' => 10,
                'max_published_sites' => 3,
                'max_custom_domains' => 3,
                'max_workspaces' => 1,
                'max_team_members' => 1,
                'ai_generation_enabled' => true,
                'ai_fact_extraction_enabled' => true,
                'can_publish' => true,
                'can_use_custom_domain' => true,
                'can_use_advanced_editor' => true,
                'can_upload_documents' => true,
                'can_use_agency_workspace' => false,
                'can_buy_credit_packs' => true,
                'priority_processing' => false,
                'support_tier' => 'Standard contact path',
            ],
        ],
        [
            'code' => 'agency',
            'name' => 'Agency Workspace',
            'description' => 'For small agencies managing multiple client websites with shared team workspaces and role-based access.',
            'billing_interval' => 'monthly',
            'price_paise' => 249900, // Proposed ₹2,499 / month
            'annual_price_paise' => 2499000, // Proposed ₹24,990 / year (10x monthly)
            'currency' => 'INR',
            'monthly_credits' => 2000,
            'project_limit' => 30,
            'published_site_limit' => 10,
            'custom_domain_limit' => 10,
            'seat_limit' => 5,
            'rollover_enabled' => false,
            'is_topup_eligible' => true,
            'tax_inclusive' => false,
            'is_active' => true,
            'is_purchasable' => true, // Test Mode Razorpay checkout when plan ID configured
            'is_commercial_finalized' => false,
            'sort_order' => 3,
            'entitlements' => [
                'max_projects' => 30,
                'max_published_sites' => 10,
                'max_custom_domains' => 10,
                'max_workspaces' => 5,
                'max_team_members' => 5,
                'ai_generation_enabled' => true,
                'ai_fact_extraction_enabled' => true,
                'can_publish' => true,
                'can_use_custom_domain' => true,
                'can_use_advanced_editor' => true,
                'can_upload_documents' => true,
                'can_use_agency_workspace' => true,
                'can_buy_credit_packs' => true,
                'priority_processing' => false,
                'support_tier' => 'Agency contact path',
            ],
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Optional One-Time Credit Top-Up Packs (TEST MODE ONLY)
    |--------------------------------------------------------------------------
    | Separate from recurring included monthly credits. Purchased credits
    | expire after 12 months by default and are consumed AFTER included credits.
    | Marked is_test_only=true; live pack pricing awaits commercial approval.
    */
    'credit_packs' => [
        [
            'code' => 'pack_250_test',
            'name' => 'Starter Boost (250 credits)',
            'description' => 'One-time top-up pack for extra website builds and section refinements.',
            'credits' => 250,
            'price_paise' => 29900, // Test hypothesis ₹299
            'currency' => 'INR',
            'expiry_months' => (int) env('KREVIORA_TOPUP_EXPIRY_MONTHS', 12),
            'is_active' => true,
            'is_test_only' => true,
            'is_purchasable' => (bool) env('KREVIORA_CREDIT_PACKS_ENABLED', false),
            'sort_order' => 1,
        ],
        [
            'code' => 'pack_750_test',
            'name' => 'Growth Pack (750 credits)',
            'description' => 'Extra AI credit reserve for active client project cycles.',
            'credits' => 750,
            'price_paise' => 74900, // Test hypothesis ₹749
            'currency' => 'INR',
            'expiry_months' => (int) env('KREVIORA_TOPUP_EXPIRY_MONTHS', 12),
            'is_active' => true,
            'is_test_only' => true,
            'is_purchasable' => (bool) env('KREVIORA_CREDIT_PACKS_ENABLED', false),
            'sort_order' => 2,
        ],
        [
            'code' => 'pack_2000_test',
            'name' => 'Agency Reserve (2,000 credits)',
            'description' => 'High-capacity one-time credit pool for multi-site launches.',
            'credits' => 2000,
            'price_paise' => 169900, // Test hypothesis ₹1,699
            'currency' => 'INR',
            'expiry_months' => (int) env('KREVIORA_TOPUP_EXPIRY_MONTHS', 12),
            'is_active' => true,
            'is_test_only' => true,
            'is_purchasable' => (bool) env('KREVIORA_CREDIT_PACKS_ENABLED', false),
            'sort_order' => 3,
        ],
    ],
];
