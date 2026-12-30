# KREVIORA

> **"From business ideas to digital experiences."**

KREVIORA is an evidence-grounded AI website builder designed for small and local businesses. Instead of generating generic templates filled with fabricated business details, KREVIORA extracts verified facts from owner-provided documents, images, and links, lets the owner review and resolve conflicts, and builds a business-specific multi-page website inside a visual editor.

- **GitHub Repository:** [https://github.com/sujalkadam2906/kreviora](https://github.com/sujalkadam2906/kreviora)
- **Author:** [Sujal Kadam](https://github.com/sujalkadam2906)

---

## 1. Problem Being Solved

Small business owners (bakeries, architecture & design studios, precision manufacturers, restaurants, hospitality venues) face two poor options when launching a website:

1. **Manual website builders** require significant design time, layout tuning, and repetitive data entry.
2. **Generic AI site generators** frequently hallucinate critical operational facts—inventing prices, opening hours, addresses, certifications, or fake customer testimonials.

KREVIORA solves this with a grounded pipeline: **every factual business claim must come from confirmed owner input or reviewed evidence**, while missing information is omitted or surfaced for review.

---

## 2. Core Features Implemented

- **Marketing Homepage & Authentication**
  - Responsive marketing homepage with interactive product demonstrations, scroll storytelling, examples showcase, and FAQ.
  - Split-screen Laravel authentication (login, registration, password reset, email verification) with strict multi-user project isolation.
- **Customer Dashboard (`Screen 02`)**
  - Workspace overview displaying real project counts, draft/published status, quick actions, and onboarding empty state.
- **Multi-Mode Project Creation & Source Upload (`Screen 03`)**
  - Supports **Hybrid**, **Upload-first**, and **Guided-first** onboarding modes.
  - Drag-and-drop upload for `PDF`, `JPG`, `JPEG`, `PNG`, and `WEBP` files (up to 10 MB application validation limit, subject to server PHP runtime limits).
  - Saved-evidence list with authorized deletion, duplicate SHA-256 detection, and structured warnings for unsupported or unreadable sources.
  - Direct URL ingestion with anti-SSRF protections (DNS/IP validation, private & cloud-metadata IP blocking, manual redirect inspection, and timeouts).
- **AI Fact Review & Business Intelligence (`Screen 04` & `05.1`)**
  - Structured business profile preserving source provenance (`owner_confirmed`, `uploaded_file`, `external_research`, `ai_inferred`).
  - Conflict detection for mismatched phone numbers, operating hours, and addresses across sources; owner can edit, confirm, reject, or add facts manually.
  - Multimodal image understanding via Google Gemini Vision (with `sha256` classification caching to avoid redundant API calls) and pure-PHP text extraction for digital PDFs inside prompt-injection boundaries (`[UNTRUSTED DOCUMENT DATA]`).
  - Asset-to-section matching across Hero, Story, Offerings, Product Showcase, and Gallery with duplicate-placement prevention.
- **AI Website Generation Engine & Visual Editor (`Screen 05`)**
  - Category-aware creative direction and structured `DesignBlueprintSchema` producing distinct themes, hero layouts, offering layouts, story presentations, and gallery variants.
  - Deterministic grounded fallback if Gemini is unconfigured, unavailable, or rate-limited.
  - Three-pane Canva-inspired visual editor with click-to-select live canvas, section reordering/visibility, persistent multi-page editing, media usage badges, 7 canonical customer website themes, real quality checks, targeted AI section editing with revert, undo/redo, debounced autosave, `localStorage` recovery, and Desktop/Tablet/Mobile previews.
  - Customer websites render inside an isolated `.public-site-root` so the platform theme never overrides a customer's brand theme.
- **Publishing, Multi-Page Delivery, Slugs & SEO (`Screen 06`)**
  - Immutable `published_snapshot` separating live published websites from working editor drafts, with one-click rollback to `previous_published_snapshot`.
  - Pre-publish readiness checklist using real validation checks (no fabricated percentage scores).
  - Persistent multi-page routing (`/sites/{slug}` and `/sites/{slug}/{pageSlug}`), returning `404` for unpublished/draft/unknown pages.
  - Slug availability checks, reserved-word protection, uniqueness enforcement, and automatic `301` redirects on published slug changes.
  - Per-page SEO metadata (title, meta description, canonical URL, Open Graph tags, favicon, robots directives), dynamic `/sitemap.xml`, per-site `/sites/{slug}/sitemap.xml`, `/robots.txt`, and grounded Schema.org JSON-LD.
  - **Custom domain management foundation**: hostname validation, ownership uniqueness, and DNS TXT verification (`_kreviora-verification.{domain}`). *(Live custom-domain HTTPS/TLS routing requires external DNS and reverse-proxy configuration.)*

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Laravel 13 / PHP 8.3 |
| **Frontend** | Inertia.js v2 + React 18 + TypeScript |
| **Styling** | Tailwind CSS 3 + Headless UI |
| **Build Tooling** | Vite 6 + Composer + npm |
| **Database** | PostgreSQL (production/local) or SQLite (local/testing) |
| **AI Integration** | Google Gemini Generative Language API (`gemini-flash-lite-latest`) |
| **Testing** | PHPUnit 12 (Feature & Unit tests) + Playwright (E2E/visual QA) |

---

## 4. Architecture Overview

```text
[ Sources: Manual Input · PDF · Images · URLs ]
                      │
                      ▼
[ DocumentProcessingService · SourceResearchService · ImageClassificationService ]
                      │
                      ▼
[ FactExtractionService & BusinessIntelligenceService ] ──▶ Owner Review & Conflict Resolution
                      │
                      ▼
[ CreativeDirectionService · DesignBlueprintSchema · WebsiteGenerationService ]
                      │
                      ▼
[ WebsiteValidationService ] ──▶ Visual Editor (Multi-Page, Draft Autosave, Undo/Redo)
                      │
                      ▼
[ PublishingService · SeoService · DomainManagementService ] ──▶ Public Site (/sites/{slug})
```

---

## 5. Local Installation & Setup

### Prerequisites

- **PHP 8.3+** with `pdo`, `pdo_sqlite` or `pdo_pgsql`, `curl`, `mbstring`, `xml`, `zip`
- **Composer** (v2.x)
- **Node.js** (v18+ / v20+) and **npm**
- **Git**

### Setup Steps

1. **Clone the repository:**
   ```bash
   git clone https://github.com/sujalkadam2906/kreviora.git
   cd kreviora
   ```

2. **Install dependencies:**
   ```bash
   composer install
   npm install
   ```

3. **Create environment configuration:**
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```

4. **Configure database in `.env`** (SQLite for quick local development, or PostgreSQL):
   ```env
   DB_CONNECTION=sqlite
   ```

5. **Run migrations:**
   ```bash
   php artisan migrate
   ```

6. **Optional — Configure Google Gemini API:**
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-flash-lite-latest
   GEMINI_TIMEOUT=30
   ```
   *Without an API key, KREVIORA falls back cleanly to deterministic grounded synthesis.*

7. **Start development servers:**
   ```bash
   # Terminal 1 — Vite dev server
   npm run dev

   # Terminal 2 — Laravel dev server
   php artisan serve
   ```
   Open `http://127.0.0.1:8000`.

---

## 6. Environment Variables Reference

See `.env.example` for the full template. Key variables:

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `APP_NAME` | No | Display name (`KREVIORA`) |
| `APP_ENV` / `APP_DEBUG` | Yes | Environment mode (`local` / `production`) |
| `APP_KEY` | Yes | Laravel encryption key (`php artisan key:generate`) |
| `APP_URL` | Yes | Application base URL |
| `DB_CONNECTION` | Yes | `pgsql` or `sqlite` |
| `SESSION_DRIVER` / `CACHE_STORE` | Yes | `database` recommended |
| `GEMINI_API_KEY` | Optional | Google Gemini API key (server-side only) |
| `GEMINI_MODEL` | No | Model name (`gemini-flash-lite-latest`) |
| `KREVIORA_PUBLIC_DOMAIN` | Optional | Base domain when subdomain routing is enabled |
| `KREVIORA_SUBDOMAIN_ROUTING` | Optional | Toggle wildcard subdomain URLs (`false` by default) |
| `KREVIORA_DNS_CNAME_TARGET` / `KREVIORA_DNS_A_RECORD` | Optional | DNS instructions shown for custom domains |
| `KREVIORA_CUSTOM_DOMAIN_SSL_MANAGED` | Optional | Set `true` only when reverse-proxy TLS is active |

---

## 7. Development, Build & Test Commands

```bash
# TypeScript check + Vite production build
npm run build

# PHPUnit feature & unit test suite
php vendor/bin/phpunit
```

---

## 8. Current Implementation Status

| Area | Status |
| :--- | :--- |
| Marketing Homepage & Split-Screen Auth | Implemented |
| Customer Dashboard (`Screen 02`) | Implemented |
| Project Creation & Source Upload (`Screen 03`) | Implemented |
| Fact Review & Business Intelligence (`Screen 04`) | Implemented |
| Real-World Intelligence & Validation (`Screen 05.1`) | Implemented |
| AI Website Generation & Visual Editor (`Screen 05`) | Implemented |
| Publishing, Snapshots, Multi-Page, Slugs & SEO (`Screen 06`) | Implemented |
| Custom Domain DNS Verification Foundation | Implemented (requires external DNS/TLS proxy) |
| Razorpay / Subscriptions / Billing | Planned (not implemented) |
| OCR for Scanned Image-Only PDFs | Planned (not implemented) |
| Persistent Cloud Object Storage (S3/R2) | Planned (not implemented) |
| Public Contact Form Email Dispatch | Planned (not implemented) |

---

## 9. Known Limitations

- **Live Deployment**: Production hosting, domain DNS, wildcard subdomains, and reverse-proxy SSL termination are separate deployment milestones.
- **File Formats**: Uploads currently support `PDF`, `JPG`, `JPEG`, `PNG`, and `WEBP`. `DOCX`, `XLSX`, and `CSV` ingestion are not implemented.
- **OCR & Perceptual Deduplication**: Image-only scanned PDFs require OCR (not yet implemented), and duplicate image detection uses exact `SHA-256` hashes rather than perceptual hashing.
- **Email Delivery**: Production email verification, password resets, and customer contact-form delivery require configuring SMTP credentials (`MAIL_*`).

---

## 10. Documentation Structure

```text
docs/
├── architecture/       # System design, AI fact integrity, subscriptions, Razorpay, ADR decisions
├── deployment/         # Checklists, deployment guides, environment variable matrix
├── development/        # Implementation plans
├── learning-guide/     # Comprehensive walkthroughs, diagrams, PDF notes
├── project-history/    # Legacy technical & demo guides (VerityWeb history)
├── project-reports/    # Audit, security, handover, and milestone reports
└── testing/            # Testing guides, reports, and Screen 08 test plan
```

Key documents:
- [docs/architecture/DECISIONS.md](docs/architecture/DECISIONS.md)
- [docs/architecture/SUBSCRIPTIONS_AND_CREDITS.md](docs/architecture/SUBSCRIPTIONS_AND_CREDITS.md)
- [docs/architecture/BILLING_AND_RAZORPAY.md](docs/architecture/BILLING_AND_RAZORPAY.md)
- [docs/deployment/ENVIRONMENT_VARIABLE_MATRIX.md](docs/deployment/ENVIRONMENT_VARIABLE_MATRIX.md)
- [docs/testing/SCREEN_08_TEST_PLAN.md](docs/testing/SCREEN_08_TEST_PLAN.md)
- [docs/project-history/VERITYWEB_COMPLETE_DEMO_AND_TECHNICAL_GUIDE.md](docs/project-history/VERITYWEB_COMPLETE_DEMO_AND_TECHNICAL_GUIDE.md)

---

## 11. Author

- **Sujal Kadam** — [github.com/sujalkadam2906](https://github.com/sujalkadam2906)

## License

MIT License.
