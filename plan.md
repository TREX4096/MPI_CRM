# Bihar Family Land Management System — Implementation Plan

> **Purpose:** Build a secure, bilingual family land-asset registry, initially focused on Bihar, that records current and historical family land, ownership, revenue records, legal matters, documents and map references.
>
> **Audience:** Claude Code / implementation agent. Treat this document as the source of truth for product scope and implementation sequence. Do not skip security, auditability, historical records or verification workflows for speed.

---

## 0. Product decisions already made

- **Ownership scope:** Entire family, including individual and jointly owned property.
- **Record scope:** All records: currently owned, inherited, disputed, transferred and sold land. Historical ownership must remain visible.
- **Access:** Family members only, with role-based permissions.
- **Maps:** Both official cadastral/Naksha material and geographical/satellite context.
- **Deployment:** Cloud-hosted, accessible to authorized family members from anywhere.
- **Initial data entry:** Manual entry and document upload first. Design the data model so OCR-assisted extraction can be added later, with mandatory human verification.
- **Languages:** English and Hindi.
- **Primary geography:** Bihar, India, but avoid hard-coding the database so that other states can be added later.
- **Required hierarchy:** District → Mauza → Deed → Khata → Plot/Khesra → Area. Also capture Bihar's administrative context where available: subdivision, Anchal/Circle and Halka.
- **Document order in the user-facing checklist:** Khatiyan → Land Receipt → LPC (Land Possession Certificate) → Naksha (if available) → Court judgement/legal documents → Land deed (seller and purchaser). Documents must also be searchable and categorizable independently; this display order must not constrain storage.
- **Core principle:** This application is a family recordkeeping and monitoring tool. It is not a government land-record system, title opinion, legal verification service or substitute for certified records and professional legal advice.

## 1. Terminology and legal/data caution

- In Bihar land-record usage, **LPC generally means Land Possession Certificate (दखल-कब्जा प्रमाण पत्र)**, not “Land Positioning Certificate”. Use the full term in the UI and label it `LPC — Land Possession Certificate`.
- Keep **Khatiyan/Record of Rights**, **Jamabandi/Register-II**, **mutation records**, **land receipts**, **LPC**, **deeds**, **survey maps** and **court orders** as distinct record types. Do not treat them as interchangeable.
- A registered deed, mutation entry, Jamabandi, land receipt or LPC must not independently trigger an automated “legally verified owner” status. Record the source and verification method, and let an authorized human reviewer record a qualified review outcome.
- Distinguish title/ownership evidence, revenue-record status, possession evidence, physical demarcation and litigation status.
- Do not assume that an online government service has a public API. Do not scrape authenticated portals, bypass CAPTCHA, automate login, or store government portal credentials. Start with user-provided downloads and manually entered references. Integrate only through documented, authorized interfaces if they become available.
- Preserve original spellings and source text (including Hindi) alongside normalized searchable fields. Do not silently normalize or overwrite source values.
- Measurement units vary. Store a normalized numeric area in square metres where conversion is reliable, plus the original value, original unit and source text. If conversion is uncertain, leave normalized area null and flag it for review. Never assume a local unit conversion.

## 2. Technology and architecture

### Required stack

- **Framework:** Current stable Next.js App Router with TypeScript.
- **Deployment:** Vercel.
- **Database:** Supabase-managed PostgreSQL.
- **Authentication:** Supabase Auth.
- **File storage:** Private Supabase Storage buckets.
- **Database access:** Supabase JS client and/or a typed server-side data-access layer. Prefer Supabase-generated TypeScript types and SQL migrations as the source of truth. Do not introduce Prisma by default; only add it if a concrete implementation need is demonstrated and it remains compatible with Supabase RLS and migrations.
- **UI:** Tailwind CSS and shadcn/ui (or accessible equivalent components).
- **Maps:** Leaflet with OpenStreetMap base layers; support cadastral raster/image overlays and GeoJSON boundaries when reliable source geometry exists.
- **Geospatial storage:** PostGIS extension in Supabase if available on the selected project. If not, retain geometry as GeoJSON/coordinate data in a deliberate compatible representation and document the limitation. Do not pretend a scanned map is georeferenced.
- **Validation:** Zod for server-side input validation.
- **Forms:** React Hook Form + Zod where useful.
- **Testing:** Vitest or Jest for unit tests; Playwright for end-to-end tests.
- **Monitoring:** Vercel logs and an error-monitoring integration only after evaluating privacy and data residency implications.

### High-level architecture

```text
Family members' browsers
        |
        v
Next.js App Router on Vercel
  - Server Components / Server Actions / Route Handlers
  - Auth-aware server data-access layer
  - Input validation and authorization
        |
        +---------------------> Supabase Auth
        |
        +---------------------> Supabase PostgreSQL
        |                         - relational land records
        |                         - ownership and history
        |                         - legal/revenue tracking
        |                         - audit events
        |
        +---------------------> Private Supabase Storage
                                  - deeds and certificates
                                  - Khatiyan and receipts
                                  - LPC and maps
                                  - court records
```

### Architectural rules

1. Keep the application a **modular monolith**. Do not create microservices for the MVP.
2. Use server-side authorization for every sensitive read and write. UI hiding is not authorization.
3. Enable Row Level Security (RLS) on every table exposed through Supabase APIs. Use a restrictive family-membership policy as the baseline.
4. Never expose the Supabase `service_role` key in browser code, client bundles, logs or public environment variables.
5. Use private storage buckets and short-lived signed URLs for downloads. Never store public links to deeds or identity documents.
6. Use SQL migrations committed to the repository. Avoid making undocumented schema changes in the Supabase dashboard.
7. Keep secrets in Vercel environment variables and local `.env.local`; commit only `.env.example` with placeholder names.
8. Use a separate Supabase project for local/development, staging (if practical) and production. Never test destructive migrations against production.
9. Store timestamps in UTC and display them in the user's local timezone. Store dates such as deed date and hearing date as date-only values where appropriate.
10. Use soft deletion or archival for important records. Physical deletion should be restricted and audited.

## 3. Product modules

### 3.1 Dashboard

Show:
- Total registered plot records and total known area, with clear labels for unknown/unverified measurements.
- District-wise and Mauza-wise land summary.
- Current, historical, transferred/sold and disputed property counts.
- Family-member-wise ownership summary, including undivided shares.
- Document completeness and missing-document counts.
- LPC, mutation, Jamabandi and revenue follow-ups.
- Open court matters and next hearing dates.
- Recently added/updated records and recent audit activity.

Do not aggregate overlapping ownership shares as though they were additional physical land. Distinguish gross parcel area from the family's calculated share and from verified demarcated area.

### 3.2 Geographic registry

Support the following hierarchy:

`State → District → Subdivision → Anchal/Circle → Halka → Mauza/Revenue Village → Khata → Plot/Khesra`

- Seed Bihar districts only from a reliable maintained reference dataset; allow administrators to correct/add administrative entries with audit history.
- Store official codes/identifiers when known, but do not invent missing codes.
- Mauza should include alternate spellings, local name, official name, Thana number and source references.
- Khata and Khesra identifiers must be stored as strings to preserve leading zeros, punctuation and local formats.
- Support multiple survey types/years and old/new plot references. Never assume a Khesra number is globally unique.
- Support plot subdivisions, mergers and renumbering through explicit relationships and events, not destructive overwrites.

### 3.3 Land registry and ownership

- A `land_parcel` is the central plot record.
- A deed may cover multiple parcels; a parcel may be referenced by multiple deeds over time.
- A parcel may have multiple co-owners. Store ownership shares as numerator/denominator (or exact decimal with documented precision), not binary floating point.
- Separate an undivided ownership share from a physically demarcated portion.
- Acquisition types: purchase, inheritance/succession, gift, partition, exchange, court decree, settlement, other/unknown.
- Track valid-from and valid-until dates, evidence document, source, verification status and reviewer.
- Sale/transfer should close or supersede relevant ownership records and create a historical event. Never erase the prior owner.
- Support seller and purchaser parties on deeds, including parties who are not application users/family members.
- Do not assume the deed purchaser and current recorded raiyat are the same person; preserve each source independently.

### 3.4 Document vault

The initial user-facing checklist order is:

1. Khatiyan
2. Land Receipt
3. **LPC — Land Possession Certificate**
4. Naksha / cadastral map (if available)
5. Court judgement and other legal documents
6. Land deed, including seller and purchaser details

Also support Jamabandi/Register-II, mutation application/order, LPC application/acknowledgement, partition/inheritance records, survey reports, demarcation reports, notices, identity/authority documents where necessary, and miscellaneous evidence.

Every document should support:
- Category and subtype.
- Original filename and stored object path.
- File MIME type, size and cryptographic checksum.
- Document number, issue/registration date, issuing authority and language where known.
- Linked Mauza, Khata, one or more plots, deed, owner, case or mutation application.
- Uploaded by, upload time, verification status, reviewer and review time.
- Versioning/replacement history. Never silently replace the original scan.
- Notes and discrepancy flags.

Upload workflow:
1. User chooses category and uploads a file.
2. User links it to the relevant land records (links may be multiple).
3. System validates type/size and stores it in a private bucket.
4. System creates document metadata and checksum.
5. Document remains `pending_review` until a reviewer checks it.
6. Reviewer marks it verified, rejected or discrepancy-found and records a note.

For MVP, manual metadata entry is sufficient. Add OCR later as a suggestion-only feature; extracted data must be visibly marked unverified until a human confirms it.

### 3.5 LPC tracker

LPC is a first-class document/workflow, not just an upload label.

Track per relevant owner/parcel/Jamabandi as applicable:
- Application/reference number.
- Application date.
- Applicant and applicant relationship to the land.
- Related Mauza, Khata, Khesra/plot and Jamabandi references.
- Issuing office/authority and circle/Anchal.
- Status: not applied, preparing, submitted, query/objection raised, approved/issued, rejected, withdrawn, unknown.
- Status last checked date and source/reference.
- Certificate number and issue date, if issued.
- Uploaded application, acknowledgement, objection, order and final certificate documents.
- Follow-up date, assigned family member and notes.

Do not infer that LPC establishes conclusive title. Explain in the UI that it is a possession-related administrative certificate and should be interpreted with the other records and applicable law.

### 3.6 Revenue and mutation tracking

- Land receipts: financial year, payment date, amount, receipt number, Jamabandi reference, payer, source and uploaded receipt.
- Jamabandi/Register-II: account number, raiyat names as recorded, Khata/Khesra/area entries, rent details, source date, record copy and verification notes.
- Mutation: application number, application date, mutation type, affected plots, parties, current status, order date, order document, appeal/objection information and follow-up date.
- Track Parimarjan/correction applications separately from mutation.
- Do not label revenue as “due” unless the relevant assessment/rule and source data justify it. Prefer “last receipt recorded” and “payment year not confirmed”.

### 3.7 Legal and dispute tracker

- Case number, case type, court/authority, location, parties, filing date, current status and assigned family contact.
- Link each case to one or more plots, deeds, owners and documents.
- Maintain a separate proceedings/hearing table: hearing date, event type, order, next date, notes and source.
- Store interim orders, final judgement/decree, appeal/revision details and case closure evidence.
- Allow status labels such as information pending, notice received, filed, ongoing, interim order, decided, appeal pending, closed, unknown.
- Never automatically mark a plot “clear” because one linked case is closed. A reviewer must consider appeals and other linked proceedings.

### 3.8 Maps and GIS

Provide two distinct map contexts:

1. **Cadastral/Naksha view:** uploaded official map sheets, survey type/year, Mauza and plot labels. If official digital map data can lawfully be obtained and used, support it as a source layer.
2. **Geographical view:** OpenStreetMap base layer and, if a properly licensed provider is selected, optional satellite imagery. Plot coordinates/polygons are user-supplied or derived from a documented georeferencing workflow.

Requirements:
- Store uploaded original map image/PDF unchanged.
- Support map sheet metadata and links to Mauza/plots.
- Support GeoJSON polygon geometry and optional PostGIS geometry.
- Allow map overlays with opacity controls and coordinate reference system metadata.
- Record georeferencing control points, method, reviewer, estimated accuracy and date.
- Clearly label approximate/unverified boundaries. Never style them as legally surveyed boundaries.
- Do not scrape or bulk-copy government map tiles. Follow portal terms, licensing and access restrictions.
- Leaflet must be loaded client-side where required by Next.js; handle SSR boundaries deliberately.

### 3.9 Family users and access control

Roles:
- `super_admin`: family system owner; manage users, roles and all records.
- `family_admin`: manage family records and invite/approve family users, but cannot alter protected system-owner settings unless granted.
- `family_editor`: create and edit land records/documents; cannot manage roles.
- `family_viewer`: read-only access to permitted family records.

MVP can begin with one family workspace, but model a `family_id`/`family_group_id` on tenant-owned data so future separation is possible.

Every user must be an active member of the family workspace to access records. New signups must not automatically gain access. Use invite/approval flow. Enforce role permissions in server-side code and RLS.

### 3.10 Notifications and reminders

- Missing required documents for a plot.
- LPC application follow-up and status-check reminders.
- Mutation/correction follow-up.
- Upcoming court hearing.
- New legal notice or uploaded order requiring review.
- User-assigned task and due date.

MVP: in-app notifications and dashboard reminders. Email/WhatsApp integrations can be considered later with explicit consent and secure provider setup. Do not send legal or sensitive documents in notification messages.

### 3.11 Audit log

Audit important actions: create/update/archive land records, ownership changes, document upload/review, role changes, case status changes and map geometry changes.

Audit entries should include actor, action, entity type/id, timestamp, and a safe before/after summary. Do not copy document contents or secrets into logs. Ordinary users must not be able to edit audit records.

---

## 4. Proposed database model

Use UUID primary keys. Use `timestamptz` for event timestamps and `date` for legal/transaction dates. Use `text` for government identifiers that may contain leading zeros or non-numeric characters. Add `family_id` to all family-owned records. Include `created_at`, `updated_at`, and where appropriate `created_by`/`updated_by`.

### 4.1 Reference and family tables

- `families`: id, name, default_language, created_at.
- `profiles`: id (matches `auth.users.id`), display_name, email, phone, preferred_language, created_at, updated_at.
- `family_memberships`: id, family_id, user_id, role, status, invited_by, joined_at.
- `family_people`: id, family_id, full_name, name_hi, relationship_label, date_of_birth (optional; avoid collecting unless needed), contact details (optional), notes, active_status. This represents a family person and is distinct from an application login.
- `states`: id, name, code.
- `districts`: id, state_id, name, name_hi, official_code, source.
- `subdivisions`: id, district_id, name, name_hi, official_code.
- `anchals`: id, subdivision_id, district_id, name, name_hi, official_code.
- `halkas`: id, anchal_id, name, name_hi, official_code.
- `mauzas`: id, halka_id, anchal_id, district_id, name, name_hi, alternate_names, thana_number, official_code, source, notes.

Keep parent references even if some administrative level is unknown; nullable fields are preferable to fabricated values.

### 4.2 Land identity tables

- `khatas`: id, family_id, mauza_id, khata_number, survey_type, survey_year, source_notes.
- `khatiyan_records`: id, family_id, mauza_id, khata_id nullable, survey_type, survey_year, raiyat_name_as_recorded, record_reference, source_document_id nullable, notes.
- `land_parcels`: id, family_id, mauza_id, khata_id nullable, khesra_number, sub_plot_number, survey_type, survey_year, original_area_value, original_area_unit, original_area_text, area_sqm nullable, land_classification_as_recorded, normalized_land_classification nullable, boundary_north/east/south/west, parcel_status, notes.
- `parcel_relationships`: id, family_id, source_parcel_id, target_parcel_id, relationship_type (`subdivided_into`, `merged_into`, `renumbered_to`, `corresponds_to`, `adjacent_to`), effective_date, evidence_document_id, notes.

Add a uniqueness strategy scoped to Mauza + survey context + Khata/Khesra/sub-plot, but do not impose a simplistic global uniqueness constraint on Khesra number.

### 4.3 Deeds and parties

- `deeds`: id, family_id, deed_number, deed_type, registration_date, registration_year, registration_office, book/volume/page details where available, consideration_amount nullable, currency, document_id nullable, source, notes.
- `deed_parties`: id, family_id, deed_id, party_role (`seller`, `purchaser`, `donor`, `donee`, `testator`, `beneficiary`, `witness`, `other`), person_name_as_recorded, family_person_id nullable, address_as_recorded, notes.
- `deed_parcels`: id, family_id, deed_id, parcel_id, transferred_area_value nullable, transferred_area_unit nullable, share_numerator nullable, share_denominator nullable, notes.

### 4.4 Ownership and history

- `ownership_interests`: id, family_id, parcel_id, family_person_id, share_numerator nullable, share_denominator nullable, interest_type (`undivided_share`, `demarcated_portion`, `full`, `unknown`), acquisition_type, valid_from, valid_until nullable, source_deed_id nullable, evidence_document_id nullable, verification_status, reviewer_id nullable, reviewed_at nullable, notes.
- `land_events`: id, family_id, parcel_id, event_type, event_date, summary, source_document_id nullable, related_deed_id nullable, related_case_id nullable, created_by, notes.

Ownership shares must be validated where known. The application must warn when recorded co-owner shares do not sum to 1 (or 100%) but must allow incomplete/unknown records to be entered with an explicit status. Never assume a missing share is zero.

### 4.5 Documents and links

- `documents`: id, family_id, category, document_type, original_filename, storage_bucket, storage_path, mime_type, size_bytes, sha256_checksum, document_number nullable, document_date nullable, issuing_authority nullable, language, verification_status, uploaded_by, uploaded_at, reviewed_by nullable, reviewed_at nullable, review_notes, version_of_document_id nullable, archived_at nullable.
- `document_links`: id, family_id, document_id, entity_type, entity_id, relationship_label. Validate entity references in server code or use dedicated link tables if stronger referential integrity is required.
- `document_versions`: id, family_id, document_id, version_number, storage_path, checksum, uploaded_by, uploaded_at, change_reason.

Prefer dedicated relational link tables for high-value relationships (parcel documents, deed documents, case documents, mutation documents) rather than relying entirely on polymorphic links.

### 4.6 Revenue, Jamabandi, LPC and mutation

- `jamabandi_records`: id, family_id, mauza_id, jamabandi_number, raiyat_name_as_recorded, khata_number_as_recorded, register_reference, source_date, source_document_id, verification_status, notes.
- `jamabandi_parcels`: id, family_id, jamabandi_record_id, parcel_id, area_as_recorded, area_unit, rent_as_recorded, notes.
- `land_receipts`: id, family_id, parcel_id nullable, jamabandi_record_id nullable, receipt_number, financial_year, payment_date, amount, currency, payer_name_as_recorded, source_document_id, verification_status, notes.
- `lpc_applications`: id, family_id, application_number, applicant_family_person_id nullable, applicant_name_as_recorded, mauza_id, jamabandi_record_id nullable, application_date, issuing_authority, status, last_status_checked_at, status_source, certificate_number nullable, issue_date nullable, assigned_to nullable, follow_up_date nullable, notes.
- `lpc_application_parcels`: id, family_id, lpc_application_id, parcel_id.
- `mutations`: id, family_id, application_number, mutation_type, application_date, status, order_date nullable, authority, source_reference, assigned_to nullable, follow_up_date nullable, notes.
- `mutation_parcels`: id, family_id, mutation_id, parcel_id.
- `correction_applications`: id, family_id, application_number, correction_type, application_date, status, authority, order_date nullable, assigned_to nullable, follow_up_date nullable, notes.

LPC status values should include: `not_applied`, `preparing`, `submitted`, `objection_or_query`, `approved_issued`, `rejected`, `withdrawn`, `unknown`. Keep application and certificate documents separately linkable.

### 4.7 Court and dispute records

- `court_cases`: id, family_id, case_number, case_year, case_type, court_name, court_location, filing_date, current_status, assigned_to nullable, next_hearing_date nullable, outcome_summary nullable, appeal_status, notes.
- `case_parties`: id, family_id, case_id, party_role, name_as_recorded, family_person_id nullable, advocate_name nullable, notes.
- `case_parcels`: id, family_id, case_id, parcel_id, nature_of_involvement, notes.
- `case_events`: id, family_id, case_id, event_date, event_type, order_summary, next_date nullable, source_document_id nullable, notes.

### 4.8 Maps and spatial data

- `map_sheets`: id, family_id, mauza_id, survey_type, survey_year, sheet_number, source, original_document_id, image_storage_path nullable, crs nullable, georeferencing_status, notes.
- `parcel_geometries`: id, family_id, parcel_id, map_sheet_id nullable, geometry_geojson or PostGIS geometry, geometry_source, crs, accuracy_meters nullable, verification_status, reviewed_by nullable, reviewed_at nullable, notes.
- `georeferencing_control_points`: id, family_id, map_sheet_id, pixel_x, pixel_y, longitude, latitude, source_description, accuracy_meters nullable.

Use PostGIS geometry with an appropriate SRID if enabled. Validate polygon geometry and coordinate ranges. Do not infer legal boundaries from satellite imagery.

### 4.9 Tasks, notifications and audit

- `tasks`: id, family_id, title, description, related_entity_type, related_entity_id, assigned_to, due_date, status, priority, created_by.
- `notifications`: id, family_id, user_id, title, body, notification_type, related_entity_type, related_entity_id, read_at, created_at.
- `audit_logs`: id, family_id, actor_user_id, action, entity_type, entity_id, before_summary JSONB, after_summary JSONB, created_at.

Audit logs should be append-only to normal application roles. Use database triggers or a controlled server-side audit function for critical mutations.

---

## 5. Security, privacy and RLS requirements

This is sensitive family and property information. Security is a release blocker, not a later enhancement.

1. Enable RLS on every family-owned table.
2. Create a helper policy/function that verifies the authenticated user has an active membership in the row's `family_id`.
3. Enforce role-specific write permissions. Viewers must not insert/update/delete. Editors must not manage membership or roles. Admins must not silently erase audit history.
4. Protect `profiles`, `family_memberships`, `family_people` and audit records with appropriately narrower policies.
5. Keep storage buckets private. Storage object paths must include an unguessable record identifier and family scope; bucket policies must verify active membership and permissions.
6. Do not trust a client-supplied `family_id`, `uploaded_by`, `reviewed_by` or role. Derive identity and membership server-side.
7. Use Supabase Auth session handling recommended for the selected Next.js version. Protect server components, route handlers and server actions.
8. Validate every input with Zod and authorize the target entity before mutation.
9. Add rate limits to invite, authentication-adjacent and upload endpoints where practical.
10. Use file size and MIME allowlists; do not trust filename extensions. Consider malware scanning before broad family access.
11. Never log signed URLs, access tokens, secrets, full identity numbers or document contents.
12. Avoid collecting Aadhaar/PAN or other sensitive identifiers unless a specific workflow genuinely requires them. If required, minimize, mask and tightly restrict access.
13. Provide account deactivation and access revocation. Removing a member must not delete their historical contributions or land records.
14. Test RLS with at least two unrelated test users and multiple roles before production.

---

## 6. Application navigation and pages

Suggested primary navigation:

- Overview
- Land Registry
  - Districts
  - Mauzas
  - Khatas
  - Plots / Khesra
  - Deeds
  - Ownership
- Documents
- Maps
- Revenue & Mutation
  - Jamabandi
  - Land Receipts
  - LPC
  - Mutation
  - Corrections
- Legal Matters
- Tasks & Alerts
- Family & Access
- Settings / Audit History

Suggested routes (adapt naming to implementation):

```text
/app
/app/land
/app/land/mauzas
/app/land/mauzas/[mauzaId]
/app/land/parcels
/app/land/parcels/[parcelId]
/app/deeds
/app/deeds/[deedId]
/app/ownership
/app/documents
/app/documents/[documentId]
/app/maps
/app/revenue/jamabandi
/app/revenue/receipts
/app/revenue/lpc
/app/revenue/mutations
/app/legal/cases
/app/legal/cases/[caseId]
/app/tasks
/app/family
/app/settings
/app/audit
```

Each plot detail page should have tabs:
- Overview
- Ownership & history
- Documents
- Revenue & Jamabandi
- LPC & mutation
- Legal matters
- Map & boundaries
- Activity/audit (permission-controlled)

Every page must have loading, empty, error and unauthorized states. Provide responsive desktop and mobile layouts.

## 7. UX and bilingual requirements

- English and Hindi toggle available throughout the application.
- Use translation dictionaries; do not scatter inline conditional language strings across components.
- Store both official/source names and normalized display/search names.
- Support Devanagari text, mixed Hindi-English search and Unicode-safe database operations.
- Keep government terminology visible in both languages where helpful: Mauza (मौजा), Anchal (अंचल), Halka (हल्का), Khata (खाता), Khesra (खेसरा), Khatiyan (खतियान), Jamabandi (जमाबंदी), LPC / Land Possession Certificate (दखल-कब्जा प्रमाण पत्र).
- Use plain, practical UI language. Avoid presenting uncertain data as confirmed.
- Show status labels with text and icons, not color alone.
- Include a global search for district, Mauza, Khata, Khesra, deed number, owner and document number.

## 8. Reports and exports

MVP reports:
- Family land register by district/Mauza.
- Plot-wise record sheet.
- Family-member-wise recorded ownership interests.
- Deed register with seller, purchaser and covered plots.
- Document checklist and missing-document report.
- Land receipt and LPC status report.
- Mutation/correction tracker.
- Open legal matters and next hearing report.
- Historical transfer/ownership timeline.

Exports must respect user permissions. Generate PDF/CSV only on the server for authorized users. Do not include sensitive personal details by default. Add an export audit event.

## 9. MVP scope and phased implementation

### Phase 0 — Repository and project foundation

- Create Next.js App Router + TypeScript project.
- Configure Tailwind and accessible component system.
- Configure linting, formatting, strict TypeScript and test framework.
- Set up Supabase local/development project and environment variables.
- Add Supabase SSR-compatible auth utilities for the chosen Next.js/Supabase versions.
- Create SQL migration workflow and generated database types.
- Add `.env.example`, README and architecture notes.
- Add a basic protected app shell and bilingual language switcher.

**Acceptance criteria:** App runs locally, deploys to a Vercel preview, login works, protected routes reject unauthenticated users, and no secrets are committed.

### Phase 1 — Family workspace and secure access

- Create family workspace and membership tables.
- Implement invite/approval flow; no public signup access to family data.
- Implement roles and RLS.
- Add family member/person directory.
- Add audit logging foundation.

**Acceptance criteria:** Two test users from different families cannot read each other's data; viewer cannot mutate; editor cannot change roles; revoked member loses access immediately.

### Phase 2 — Geographic hierarchy and land registry

- Add state/district/subdivision/Anchal/Halka/Mauza reference data.
- Build CRUD and search for Mauzas, Khatas and plots.
- Add survey type/year and old/new plot relationships.
- Build deed and deed-party entry.
- Build many-to-many deed/plot links.
- Build ownership interests and history.
- Add validation for ownership share totals and area units.

**Acceptance criteria:** One deed can link to multiple plots; one plot can have multiple historical deeds and co-owners; old ownership remains visible after transfer; Khesra identifiers preserve formatting.

### Phase 3 — Document vault and LPC

- Create private Storage bucket and RLS policies.
- Build upload, metadata, document-to-record linking, preview/download and review workflow.
- Add document categories and checklist in the required order: Khatiyan → Land Receipt → LPC → Naksha → Court/legal → Deed.
- Build LPC application tracker and certificate records.
- Add missing-document indicators at plot and Mauza levels.
- Add checksum, file validation and versioning.

**Acceptance criteria:** A document is inaccessible to non-members; upload metadata is linked to the correct plot; replacement preserves the prior version; LPC application and final certificate can be tracked independently; document is not marked verified without reviewer action.

### Phase 4 — Revenue, Jamabandi and mutation

- Build Jamabandi/Register-II records and plot links.
- Build land receipt history by financial year.
- Build mutation and correction trackers.
- Add source and last-checked metadata.

**Acceptance criteria:** Multiple receipts can be stored for one parcel/Jamabandi; status and source dates are visible; missing or stale data is not represented as a confirmed legal defect.

### Phase 5 — Legal tracking

- Build cases, parties, parcel links and case events/hearings.
- Link orders/judgements/notices to cases and affected plots.
- Add follow-up tasks and next-hearing dashboard.

**Acceptance criteria:** One case can affect multiple plots; a plot can be linked to multiple cases; appeal and interim-order history remains available.

### Phase 6 — Maps

- Add Leaflet map explorer and OSM base layer with correct attribution.
- Add map-sheet uploads and Mauza/plot linking.
- Add GeoJSON/PostGIS support and georeferencing metadata.
- Add plot overlays only where reliable geometry exists.
- Add clear visual distinction between official/source map, georeferenced overlay and approximate location.

**Acceptance criteria:** Map uploads remain accessible privately; a plot without reliable geometry is not drawn as an authoritative polygon; overlay CRS and accuracy are visible; map attribution/licensing requirements are met.

### Phase 7 — Dashboard, reports and reminders

- Build portfolio metrics and filters.
- Build document completeness and missing record reports.
- Build tasks/reminders and notification center.
- Add CSV/PDF exports with permission checks and audit entries.

**Acceptance criteria:** Counts are calculated without double-counting shared ownership; exports match applied filters and respect access control; reminders can be assigned and completed.

### Phase 8 — OCR and optional integrations

Only after the manual workflow is stable:
- Add OCR as a draft extraction service for Hindi/English scans.
- Extract candidate deed number, parties, dates, Mauza, Khata, Khesra and area.
- Show source page/crop and confidence where available.
- Require user confirmation for every extracted field.
- Evaluate official Bihar portal integrations only where terms, APIs and permissions allow.

**Acceptance criteria:** OCR never silently changes verified records; low-confidence or ambiguous fields are flagged; original document remains unchanged.

---

## 10. Testing strategy

### Unit tests
- Area conversion and preservation of original units.
- Ownership fraction arithmetic and validation.
- Document checklist calculations.
- Status transitions for LPC, mutation and court cases.
- Hindi/Unicode search normalization.

### Integration tests
- RLS for each role and family boundary.
- Private Storage upload/download policies.
- Document linking and version history.
- Ownership transfer and audit trail.
- Deed-to-many-plots and case-to-many-plots relationships.

### End-to-end tests
- Invite family member → accept → access workspace.
- Create Mauza → Khata → plot.
- Create deed → add seller/purchaser → link multiple plots.
- Add multiple co-owners and record shares.
- Upload Khatiyan, receipt, LPC and deed; review them.
- Add LPC application and issue certificate.
- Add court case and next hearing.
- View a map sheet and plot overlay.
- Export a family land register.

Use synthetic test data. Do not use real family deeds or personal identifiers in automated test fixtures.

---

## 11. Deployment and operations

### Supabase setup

1. Create development and production Supabase projects.
2. Enable required extensions (including PostGIS only if supported/needed).
3. Apply committed SQL migrations.
4. Configure Auth redirect URLs for local, Vercel preview and production domains.
5. Create private document/map storage buckets and policies.
6. Configure backups and test restoration before production use.
7. Generate TypeScript database types from the project schema.

### Vercel setup

1. Connect the Git repository to Vercel.
2. Configure production and preview environment variables separately.
3. Set Supabase URL and publishable/anon key as appropriate for the client; set service-role key only as a server-only secret if a narrowly scoped administrative task requires it.
4. Configure production site URL and Supabase Auth redirect allowlist.
5. Deploy preview builds for pull requests.
6. Run migration steps deliberately; do not automatically run destructive production migrations during every preview build.
7. Verify authentication, storage access, RLS and map behavior on the deployed domain.

### Required environment variables

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# Use the current Supabase publishable key naming if the project uses it.
# Keep all privileged keys server-only:
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Do not expose `SUPABASE_SERVICE_ROLE_KEY` through any `NEXT_PUBLIC_` variable. Prefer the current Supabase publishable key format for new projects and document whichever key type is configured.

### Operational requirements

- Document backup frequency, retention and restore procedure.
- Test a restore into a non-production project.
- Set file-size limits and storage quotas.
- Add basic health/error monitoring without logging private document content.
- Keep a production change log and migration rollback plan.
- Document who in the family is responsible for account invitations, record review and periodic backups.

---

## 12. Initial seed and pilot data

Start with **one real Mauza and a small number of plots**, not the entire family portfolio.

Pilot entry sequence:
1. Enter district, subdivision, Anchal, Halka and Mauza as recorded in source documents.
2. Enter Khata and Khesra identifiers with survey context.
3. Enter plot area exactly as written and preserve original units.
4. Upload Khatiyan.
5. Upload the latest available land receipt.
6. Add LPC application/certificate status and upload available documents.
7. Upload Naksha/map sheet if available.
8. Add court documents and link affected plots if applicable.
9. Enter deed number/date, seller and purchaser, and link every covered plot.
10. Add family ownership interests and evidence.
11. Compare the entered records against source documents and record discrepancies without overwriting source values.

Use fictional/sample data in development. For the pilot, obtain explicit family approval before uploading sensitive documents to the cloud. Confirm who is allowed to see each document category.

---

## 13. Claude Code working instructions

When implementing this plan:

1. First inspect the repository and report its current state. Do not overwrite an existing project without understanding it.
2. Read this entire `plan.md` before coding.
3. Produce a short implementation checklist and identify any genuine blockers. Do not ask questions already answered in this plan.
4. Implement one phase at a time, in order. After each phase, run type checks, lint, tests and build; report results and remaining issues.
5. Before schema implementation, propose the SQL schema and RLS policy design. Ensure every family-owned table has `family_id` and an appropriate policy.
6. Do not invent Bihar government codes, portal APIs, map services, legal interpretations or unit conversions. Mark unknown source data as unknown.
7. Do not fabricate property records or seed real-looking family assets. Use clearly fictional fixtures.
8. Do not mark legal ownership, documents, boundaries or government records as verified automatically.
9. Keep UI, database types, validation schemas and tests aligned. Commit SQL migrations and update generated types after schema changes.
10. Prefer accessible, responsive components and bilingual labels from the start.
11. Keep credentials out of source control. If required environment variables are missing, create/update `.env.example` and explain exactly what the developer must configure; never ask the user to paste secrets into chat.
12. Do not deploy production or run destructive production migrations without explicit approval.
13. At the end of each phase, provide: files changed, database changes, commands run, test results, manual setup required and next phase.
14. If a requirement conflicts with platform capabilities or legal/portal restrictions, explain the limitation and propose a safe alternative rather than silently dropping the requirement.

## 14. Definition of done for the first usable release

The first usable release is complete when an authorized family user can:

- Sign in and access only the approved family workspace.
- Add a Mauza, Khata and plot with survey context and original area details.
- Add a deed with seller/purchaser details and link it to multiple plots.
- Record individual/joint family ownership and preserve prior ownership history.
- Upload and review Khatiyan, Land Receipt, LPC, Naksha, court/legal documents and deeds in the specified checklist order.
- Track LPC applications and issued certificates separately.
- Track Jamabandi, mutation, land receipts and court matters.
- View a district/Mauza portfolio dashboard and a plot detail page.
- View an uploaded cadastral map and any properly sourced/georeferenced plot geometry without confusing approximate locations with legal boundaries.
- See missing documents, pending reviews and assigned follow-ups.
- Export a permission-controlled land register.
- Pass RLS, storage privacy, ownership-history and core end-to-end tests.

**Release gate:** Do not onboard the full family portfolio until access controls, private file storage, backup restoration and audit history have been tested successfully.

---

## 15. Useful official reference portals

Use these as user-operated reference portals. Verify current portal behavior, terms and available services during implementation; do not assume API access.

- Bihar Bhumi: https://biharbhumi.bihar.gov.in/
- Bihar Bhu-Naksha: https://bhunaksha.bihar.gov.in/10/index.jsp
- Bihar Bhu-Abhilekh: https://bhuabhilekh.bihar.gov.in/
- Bihar Revenue and Land Reforms Department: https://land.bihar.gov.in/
- Directorate of Land Records and Survey: https://dlrs.bihar.gov.in/
- Parimarjan Plus: https://parimarjanplus.bihar.gov.in/

