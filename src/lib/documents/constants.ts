// Plan.md section 3.4 / 3.6 document categories, kept in the user-facing
// checklist order from plan.md section 0 and 3.4. Storage and search are
// independent of this order — see DOCUMENT_CATEGORIES for the full set.
export const DOCUMENT_CHECKLIST_ORDER = [
  "khatiyan",
  "land_receipt",
  "lpc_application",
  "lpc_certificate",
  "naksha",
  "court_legal",
  "deed",
] as const;

export const DOCUMENT_CATEGORIES = [
  "khatiyan",
  "land_receipt",
  "lpc_application",
  "lpc_certificate",
  "naksha",
  "court_legal",
  "deed",
  "jamabandi",
  "mutation",
  "correction_application",
  "partition_inheritance",
  "survey_report",
  "demarcation_report",
  "notice",
  "identity_authority",
  "miscellaneous",
] as const;

export const DOCUMENT_ENTITY_TYPES = [
  "land_parcel",
  "khata",
  "khatiyan_record",
  "mauza",
  "deed",
  "ownership_interest",
  "jamabandi_record",
  "land_receipt",
  "lpc_application",
  "mutation",
  "correction_application",
  "court_case",
  "family_person",
  "map_sheet",
] as const;

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/tiff",
];

export const MAX_DOCUMENT_SIZE_BYTES = 25 * 1024 * 1024; // keep in sync with supabase/config.toml storage.file_size_limit
