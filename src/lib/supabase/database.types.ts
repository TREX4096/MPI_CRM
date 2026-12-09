/**
 * Hand-written to mirror supabase/migrations exactly, because this
 * environment has no Docker/Supabase CLI to run `supabase gen types`
 * against a live project. Once a real Supabase project exists, regenerate
 * with:
 *   npx supabase gen types typescript --project-id <id> > src/lib/supabase/database.types.ts
 * and reconcile any drift against the migrations in supabase/migrations.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type WithOptional<Row, K extends keyof Row> = Omit<Row, K> & Partial<Pick<Row, K>>;

// ---------------------------------------------------------------------------
// Families and access
// ---------------------------------------------------------------------------

export type FamilyRow = {
  id: string;
  name: string;
  default_language: "en" | "hi";
  created_at: string;
  updated_at: string;
}
export type FamilyInsert = WithOptional<FamilyRow, "id" | "default_language" | "created_at" | "updated_at">;
export type FamilyUpdate = Partial<FamilyInsert>;

export type ProfileRow = {
  id: string;
  display_name: string | null;
  email: string | null;
  phone: string | null;
  preferred_language: "en" | "hi";
  created_at: string;
  updated_at: string;
}
export type ProfileInsert = WithOptional<ProfileRow, "display_name" | "email" | "phone" | "preferred_language" | "created_at" | "updated_at">;
export type ProfileUpdate = Partial<ProfileInsert>;

export type FamilyRole = "super_admin" | "family_admin" | "family_editor" | "family_viewer";
export type MembershipStatus = "invited" | "active" | "revoked";

export type FamilyMembershipRow = {
  id: string;
  family_id: string;
  user_id: string;
  role: FamilyRole;
  status: MembershipStatus;
  invited_by: string | null;
  joined_at: string | null;
  created_at: string;
  updated_at: string;
}
export type FamilyMembershipInsert = WithOptional<FamilyMembershipRow, "id" | "status" | "invited_by" | "joined_at" | "created_at" | "updated_at">;
export type FamilyMembershipUpdate = Partial<FamilyMembershipInsert>;

export type FamilyPersonRow = {
  id: string;
  family_id: string;
  full_name: string;
  name_hi: string | null;
  relationship_label: string | null;
  date_of_birth: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  notes: string | null;
  active_status: boolean;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
export type FamilyPersonInsert = WithOptional<
  FamilyPersonRow,
  "id" | "name_hi" | "relationship_label" | "date_of_birth" | "contact_phone" | "contact_email" | "notes" | "active_status" | "created_by" | "updated_by" | "created_at" | "updated_at"
>;
export type FamilyPersonUpdate = Partial<FamilyPersonInsert>;

// ---------------------------------------------------------------------------
// Geographic reference data
// ---------------------------------------------------------------------------

export type StateRow = {
  id: string;
  name: string;
  code: string | null;
  created_at: string;
  updated_at: string;
}
export type StateInsert = WithOptional<StateRow, "id" | "code" | "created_at" | "updated_at">;

export type DistrictRow = {
  id: string;
  state_id: string;
  name: string;
  name_hi: string | null;
  official_code: string | null;
  source: string | null;
  created_at: string;
  updated_at: string;
}
export type DistrictInsert = WithOptional<DistrictRow, "id" | "name_hi" | "official_code" | "source" | "created_at" | "updated_at">;

export type SubdivisionRow = {
  id: string;
  district_id: string;
  name: string;
  name_hi: string | null;
  official_code: string | null;
  created_at: string;
  updated_at: string;
}
export type SubdivisionInsert = WithOptional<SubdivisionRow, "id" | "name_hi" | "official_code" | "created_at" | "updated_at">;

export type AnchalRow = {
  id: string;
  subdivision_id: string | null;
  district_id: string;
  name: string;
  name_hi: string | null;
  official_code: string | null;
  created_at: string;
  updated_at: string;
}
export type AnchalInsert = WithOptional<AnchalRow, "id" | "subdivision_id" | "name_hi" | "official_code" | "created_at" | "updated_at">;

export type HalkaRow = {
  id: string;
  anchal_id: string;
  name: string;
  name_hi: string | null;
  official_code: string | null;
  created_at: string;
  updated_at: string;
}
export type HalkaInsert = WithOptional<HalkaRow, "id" | "name_hi" | "official_code" | "created_at" | "updated_at">;

export type MauzaRow = {
  id: string;
  halka_id: string | null;
  anchal_id: string;
  district_id: string;
  name: string;
  name_hi: string | null;
  alternate_names: string[] | null;
  thana_number: string | null;
  official_code: string | null;
  source: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export type MauzaInsert = WithOptional<
  MauzaRow,
  "id" | "halka_id" | "name_hi" | "alternate_names" | "thana_number" | "official_code" | "source" | "notes" | "created_at" | "updated_at"
>;
export type MauzaUpdate = Partial<MauzaInsert>;

// ---------------------------------------------------------------------------
// Land identity
// ---------------------------------------------------------------------------

export type KhataRow = {
  id: string;
  family_id: string;
  mauza_id: string;
  khata_number: string;
  survey_type: string | null;
  survey_year: string | null;
  source_notes: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
export type KhataInsert = WithOptional<KhataRow, "id" | "survey_type" | "survey_year" | "source_notes" | "created_by" | "updated_by" | "created_at" | "updated_at">;
export type KhataUpdate = Partial<KhataInsert>;

export type KhatiyanRecordRow = {
  id: string;
  family_id: string;
  mauza_id: string;
  khata_id: string | null;
  survey_type: string | null;
  survey_year: string | null;
  raiyat_name_as_recorded: string;
  record_reference: string | null;
  source_document_id: string | null;
  notes: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
export type KhatiyanRecordInsert = WithOptional<
  KhatiyanRecordRow,
  "id" | "khata_id" | "survey_type" | "survey_year" | "record_reference" | "source_document_id" | "notes" | "created_by" | "updated_by" | "created_at" | "updated_at"
>;
export type KhatiyanRecordUpdate = Partial<KhatiyanRecordInsert>;

export type ParcelStatus = "active" | "subdivided" | "merged" | "renumbered" | "disputed" | "transferred" | "sold" | "archived";

export type LandParcelRow = {
  id: string;
  family_id: string;
  mauza_id: string;
  khata_id: string | null;
  khesra_number: string;
  sub_plot_number: string | null;
  survey_type: string | null;
  survey_year: string | null;
  original_area_value: number | null;
  original_area_unit: string | null;
  original_area_text: string | null;
  area_sqm: number | null;
  land_classification_as_recorded: string | null;
  normalized_land_classification: string | null;
  boundary_north: string | null;
  boundary_east: string | null;
  boundary_south: string | null;
  boundary_west: string | null;
  parcel_status: ParcelStatus;
  notes: string | null;
  archived_at: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
export type LandParcelInsert = WithOptional<
  LandParcelRow,
  | "id"
  | "khata_id"
  | "sub_plot_number"
  | "survey_type"
  | "survey_year"
  | "original_area_value"
  | "original_area_unit"
  | "original_area_text"
  | "area_sqm"
  | "land_classification_as_recorded"
  | "normalized_land_classification"
  | "boundary_north"
  | "boundary_east"
  | "boundary_south"
  | "boundary_west"
  | "parcel_status"
  | "notes"
  | "archived_at"
  | "created_by"
  | "updated_by"
  | "created_at"
  | "updated_at"
>;
export type LandParcelUpdate = Partial<LandParcelInsert>;

export type ParcelRelationshipType = "subdivided_into" | "merged_into" | "renumbered_to" | "corresponds_to" | "adjacent_to";

export type ParcelRelationshipRow = {
  id: string;
  family_id: string;
  source_parcel_id: string;
  target_parcel_id: string;
  relationship_type: ParcelRelationshipType;
  effective_date: string | null;
  evidence_document_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
}
export type ParcelRelationshipInsert = WithOptional<ParcelRelationshipRow, "id" | "effective_date" | "evidence_document_id" | "notes" | "created_by" | "created_at">;

// ---------------------------------------------------------------------------
// Deeds and parties
// ---------------------------------------------------------------------------

export type DeedType = "sale" | "gift" | "partition" | "exchange" | "settlement" | "will" | "court_decree" | "other" | "unknown";

export type DeedRow = {
  id: string;
  family_id: string;
  deed_number: string | null;
  deed_type: DeedType;
  registration_date: string | null;
  registration_year: string | null;
  registration_office: string | null;
  book_volume_page: string | null;
  consideration_amount: number | null;
  currency: string | null;
  document_id: string | null;
  source: string | null;
  notes: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
export type DeedInsert = WithOptional<
  DeedRow,
  | "id"
  | "deed_number"
  | "registration_date"
  | "registration_year"
  | "registration_office"
  | "book_volume_page"
  | "consideration_amount"
  | "currency"
  | "document_id"
  | "source"
  | "notes"
  | "created_by"
  | "updated_by"
  | "created_at"
  | "updated_at"
>;
export type DeedUpdate = Partial<DeedInsert>;

export type DeedPartyRole = "seller" | "purchaser" | "donor" | "donee" | "testator" | "beneficiary" | "witness" | "other";

export type DeedPartyRow = {
  id: string;
  family_id: string;
  deed_id: string;
  party_role: DeedPartyRole;
  person_name_as_recorded: string;
  family_person_id: string | null;
  address_as_recorded: string | null;
  notes: string | null;
  created_at: string;
}
export type DeedPartyInsert = WithOptional<DeedPartyRow, "id" | "family_person_id" | "address_as_recorded" | "notes" | "created_at">;

export type DeedParcelRow = {
  id: string;
  family_id: string;
  deed_id: string;
  parcel_id: string;
  transferred_area_value: number | null;
  transferred_area_unit: string | null;
  share_numerator: number | null;
  share_denominator: number | null;
  notes: string | null;
  created_at: string;
}
export type DeedParcelInsert = WithOptional<
  DeedParcelRow,
  "id" | "transferred_area_value" | "transferred_area_unit" | "share_numerator" | "share_denominator" | "notes" | "created_at"
>;

// ---------------------------------------------------------------------------
// Ownership and events
// ---------------------------------------------------------------------------

export type InterestType = "undivided_share" | "demarcated_portion" | "full" | "unknown";
export type AcquisitionType = "purchase" | "inheritance" | "gift" | "partition" | "exchange" | "court_decree" | "settlement" | "other" | "unknown";
export type VerificationStatus = "pending_review" | "verified" | "rejected" | "discrepancy_found";

export type OwnershipInterestRow = {
  id: string;
  family_id: string;
  parcel_id: string;
  family_person_id: string;
  share_numerator: number | null;
  share_denominator: number | null;
  interest_type: InterestType;
  acquisition_type: AcquisitionType;
  valid_from: string | null;
  valid_until: string | null;
  source_deed_id: string | null;
  evidence_document_id: string | null;
  verification_status: VerificationStatus;
  reviewer_id: string | null;
  reviewed_at: string | null;
  notes: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
export type OwnershipInterestInsert = WithOptional<
  OwnershipInterestRow,
  | "id"
  | "share_numerator"
  | "share_denominator"
  | "valid_from"
  | "valid_until"
  | "source_deed_id"
  | "evidence_document_id"
  | "verification_status"
  | "reviewer_id"
  | "reviewed_at"
  | "notes"
  | "created_by"
  | "updated_by"
  | "created_at"
  | "updated_at"
>;
export type OwnershipInterestUpdate = Partial<OwnershipInterestInsert>;

export type LandEventType = "acquired" | "transferred" | "sold" | "partitioned" | "merged" | "subdivided" | "renumbered" | "dispute_opened" | "dispute_closed" | "other";

export type LandEventRow = {
  id: string;
  family_id: string;
  parcel_id: string;
  event_type: LandEventType;
  event_date: string | null;
  summary: string;
  source_document_id: string | null;
  related_deed_id: string | null;
  related_case_id: string | null;
  created_by: string | null;
  notes: string | null;
  created_at: string;
}
export type LandEventInsert = WithOptional<
  LandEventRow,
  "id" | "event_date" | "source_document_id" | "related_deed_id" | "related_case_id" | "created_by" | "notes" | "created_at"
>;

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

export type DocumentCategory =
  | "khatiyan"
  | "land_receipt"
  | "lpc_application"
  | "lpc_certificate"
  | "naksha"
  | "court_legal"
  | "deed"
  | "jamabandi"
  | "mutation"
  | "correction_application"
  | "partition_inheritance"
  | "survey_report"
  | "demarcation_report"
  | "notice"
  | "identity_authority"
  | "miscellaneous";

export type DocumentRow = {
  id: string;
  family_id: string;
  category: DocumentCategory;
  document_type: string | null;
  original_filename: string;
  storage_bucket: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  sha256_checksum: string;
  document_number: string | null;
  document_date: string | null;
  issuing_authority: string | null;
  language: string | null;
  verification_status: VerificationStatus;
  uploaded_by: string;
  uploaded_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  version_of_document_id: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}
export type DocumentInsert = WithOptional<
  DocumentRow,
  | "id"
  | "document_type"
  | "storage_bucket"
  | "document_number"
  | "document_date"
  | "issuing_authority"
  | "language"
  | "verification_status"
  | "uploaded_at"
  | "reviewed_by"
  | "reviewed_at"
  | "review_notes"
  | "version_of_document_id"
  | "archived_at"
  | "created_at"
  | "updated_at"
>;
export type DocumentUpdate = Partial<DocumentInsert>;

export type DocumentEntityType =
  | "land_parcel"
  | "khata"
  | "khatiyan_record"
  | "mauza"
  | "deed"
  | "ownership_interest"
  | "jamabandi_record"
  | "land_receipt"
  | "lpc_application"
  | "mutation"
  | "correction_application"
  | "court_case"
  | "family_person"
  | "map_sheet";

export type DocumentLinkRow = {
  id: string;
  family_id: string;
  document_id: string;
  entity_type: DocumentEntityType;
  entity_id: string;
  relationship_label: string | null;
  created_at: string;
}
export type DocumentLinkInsert = WithOptional<DocumentLinkRow, "id" | "relationship_label" | "created_at">;

export type DocumentVersionRow = {
  id: string;
  family_id: string;
  document_id: string;
  version_number: number;
  storage_path: string;
  checksum: string;
  uploaded_by: string;
  uploaded_at: string;
  change_reason: string | null;
}
export type DocumentVersionInsert = WithOptional<DocumentVersionRow, "id" | "uploaded_at" | "change_reason">;

// ---------------------------------------------------------------------------
// Revenue, Jamabandi, LPC, mutation
// ---------------------------------------------------------------------------

export type JamabandiRecordRow = {
  id: string;
  family_id: string;
  mauza_id: string;
  jamabandi_number: string | null;
  raiyat_name_as_recorded: string;
  khata_number_as_recorded: string | null;
  register_reference: string | null;
  source_date: string | null;
  source_document_id: string | null;
  verification_status: VerificationStatus;
  notes: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
export type JamabandiRecordInsert = WithOptional<
  JamabandiRecordRow,
  "id" | "jamabandi_number" | "khata_number_as_recorded" | "register_reference" | "source_date" | "source_document_id" | "verification_status" | "notes" | "created_by" | "updated_by" | "created_at" | "updated_at"
>;

export type JamabandiParcelRow = {
  id: string;
  family_id: string;
  jamabandi_record_id: string;
  parcel_id: string;
  area_as_recorded: string | null;
  area_unit: string | null;
  rent_as_recorded: string | null;
  notes: string | null;
  created_at: string;
}
export type JamabandiParcelInsert = WithOptional<JamabandiParcelRow, "id" | "area_as_recorded" | "area_unit" | "rent_as_recorded" | "notes" | "created_at">;

export type LandReceiptRow = {
  id: string;
  family_id: string;
  parcel_id: string | null;
  jamabandi_record_id: string | null;
  receipt_number: string | null;
  financial_year: string | null;
  payment_date: string | null;
  amount: number | null;
  currency: string | null;
  payer_name_as_recorded: string | null;
  source_document_id: string | null;
  verification_status: VerificationStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
export type LandReceiptInsert = WithOptional<
  LandReceiptRow,
  | "id"
  | "parcel_id"
  | "jamabandi_record_id"
  | "receipt_number"
  | "financial_year"
  | "payment_date"
  | "amount"
  | "currency"
  | "payer_name_as_recorded"
  | "source_document_id"
  | "verification_status"
  | "notes"
  | "created_by"
  | "created_at"
  | "updated_at"
>;

export type LpcStatus = "not_applied" | "preparing" | "submitted" | "objection_or_query" | "approved_issued" | "rejected" | "withdrawn" | "unknown";

export type LpcApplicationRow = {
  id: string;
  family_id: string;
  application_number: string | null;
  applicant_family_person_id: string | null;
  applicant_name_as_recorded: string | null;
  mauza_id: string;
  jamabandi_record_id: string | null;
  application_date: string | null;
  issuing_authority: string | null;
  status: LpcStatus;
  last_status_checked_at: string | null;
  status_source: string | null;
  certificate_number: string | null;
  issue_date: string | null;
  assigned_to: string | null;
  follow_up_date: string | null;
  notes: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
export type LpcApplicationInsert = WithOptional<
  LpcApplicationRow,
  | "id"
  | "application_number"
  | "applicant_family_person_id"
  | "applicant_name_as_recorded"
  | "jamabandi_record_id"
  | "application_date"
  | "issuing_authority"
  | "status"
  | "last_status_checked_at"
  | "status_source"
  | "certificate_number"
  | "issue_date"
  | "assigned_to"
  | "follow_up_date"
  | "notes"
  | "created_by"
  | "updated_by"
  | "created_at"
  | "updated_at"
>;
export type LpcApplicationUpdate = Partial<LpcApplicationInsert>;

export type LpcApplicationParcelRow = {
  id: string;
  family_id: string;
  lpc_application_id: string;
  parcel_id: string;
}
export type LpcApplicationParcelInsert = WithOptional<LpcApplicationParcelRow, "id">;

export type MutationStatus = "submitted" | "under_process" | "query_raised" | "approved" | "rejected" | "appealed" | "withdrawn" | "unknown";

export type MutationRow = {
  id: string;
  family_id: string;
  application_number: string | null;
  mutation_type: string | null;
  application_date: string | null;
  status: MutationStatus;
  order_date: string | null;
  order_document_id: string | null;
  authority: string | null;
  source_reference: string | null;
  assigned_to: string | null;
  follow_up_date: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
export type MutationInsert = WithOptional<
  MutationRow,
  | "id"
  | "application_number"
  | "mutation_type"
  | "application_date"
  | "status"
  | "order_date"
  | "order_document_id"
  | "authority"
  | "source_reference"
  | "assigned_to"
  | "follow_up_date"
  | "notes"
  | "created_by"
  | "created_at"
  | "updated_at"
>;

export type MutationParcelRow = {
  id: string;
  family_id: string;
  mutation_id: string;
  parcel_id: string;
}
export type MutationParcelInsert = WithOptional<MutationParcelRow, "id">;

export type CorrectionStatus = "submitted" | "under_process" | "query_raised" | "approved" | "rejected" | "withdrawn" | "unknown";

export type CorrectionApplicationRow = {
  id: string;
  family_id: string;
  application_number: string | null;
  correction_type: string | null;
  application_date: string | null;
  status: CorrectionStatus;
  authority: string | null;
  order_date: string | null;
  assigned_to: string | null;
  follow_up_date: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
export type CorrectionApplicationInsert = WithOptional<
  CorrectionApplicationRow,
  "id" | "application_number" | "correction_type" | "application_date" | "status" | "authority" | "order_date" | "assigned_to" | "follow_up_date" | "notes" | "created_by" | "created_at" | "updated_at"
>;

// ---------------------------------------------------------------------------
// Legal / court cases
// ---------------------------------------------------------------------------

export type CourtCaseStatus = "information_pending" | "notice_received" | "filed" | "ongoing" | "interim_order" | "decided" | "appeal_pending" | "closed" | "unknown";

export type CourtCaseRow = {
  id: string;
  family_id: string;
  case_number: string | null;
  case_year: string | null;
  case_type: string | null;
  court_name: string | null;
  court_location: string | null;
  filing_date: string | null;
  current_status: CourtCaseStatus;
  assigned_to: string | null;
  next_hearing_date: string | null;
  outcome_summary: string | null;
  appeal_status: string | null;
  notes: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
export type CourtCaseInsert = WithOptional<
  CourtCaseRow,
  | "id"
  | "case_number"
  | "case_year"
  | "case_type"
  | "court_name"
  | "court_location"
  | "filing_date"
  | "current_status"
  | "assigned_to"
  | "next_hearing_date"
  | "outcome_summary"
  | "appeal_status"
  | "notes"
  | "created_by"
  | "updated_by"
  | "created_at"
  | "updated_at"
>;
export type CourtCaseUpdate = Partial<CourtCaseInsert>;

export type CasePartyRole = "plaintiff" | "defendant" | "appellant" | "respondent" | "witness" | "other";

export type CasePartyRow = {
  id: string;
  family_id: string;
  case_id: string;
  party_role: CasePartyRole;
  name_as_recorded: string;
  family_person_id: string | null;
  advocate_name: string | null;
  notes: string | null;
  created_at: string;
}
export type CasePartyInsert = WithOptional<CasePartyRow, "id" | "family_person_id" | "advocate_name" | "notes" | "created_at">;

export type CaseParcelRow = {
  id: string;
  family_id: string;
  case_id: string;
  parcel_id: string;
  nature_of_involvement: string | null;
  notes: string | null;
}
export type CaseParcelInsert = WithOptional<CaseParcelRow, "id" | "nature_of_involvement" | "notes">;

export type CaseEventRow = {
  id: string;
  family_id: string;
  case_id: string;
  event_date: string | null;
  event_type: string | null;
  order_summary: string | null;
  next_date: string | null;
  source_document_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
}
export type CaseEventInsert = WithOptional<
  CaseEventRow,
  "id" | "event_date" | "event_type" | "order_summary" | "next_date" | "source_document_id" | "notes" | "created_by" | "created_at"
>;

// ---------------------------------------------------------------------------
// Maps
// ---------------------------------------------------------------------------

export type GeoreferencingStatus = "not_georeferenced" | "approximate" | "control_points_set" | "reviewed";

export type MapSheetRow = {
  id: string;
  family_id: string;
  mauza_id: string;
  survey_type: string | null;
  survey_year: string | null;
  sheet_number: string | null;
  source: string | null;
  original_document_id: string | null;
  image_storage_path: string | null;
  crs: string | null;
  georeferencing_status: GeoreferencingStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
export type MapSheetInsert = WithOptional<
  MapSheetRow,
  | "id"
  | "survey_type"
  | "survey_year"
  | "sheet_number"
  | "source"
  | "original_document_id"
  | "image_storage_path"
  | "crs"
  | "georeferencing_status"
  | "notes"
  | "created_by"
  | "created_at"
  | "updated_at"
>;

export type GeometrySource = "user_supplied" | "georeferenced_scan" | "approximate_point" | "derived" | "unknown";

export type ParcelGeometryRow = {
  id: string;
  family_id: string;
  parcel_id: string;
  map_sheet_id: string | null;
  geometry_geojson: Json;
  geometry_source: GeometrySource;
  crs: string;
  accuracy_meters: number | null;
  verification_status: VerificationStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export type ParcelGeometryInsert = WithOptional<
  ParcelGeometryRow,
  "id" | "map_sheet_id" | "crs" | "accuracy_meters" | "verification_status" | "reviewed_by" | "reviewed_at" | "notes" | "created_at" | "updated_at"
>;

export type GeoreferencingControlPointRow = {
  id: string;
  family_id: string;
  map_sheet_id: string;
  pixel_x: number;
  pixel_y: number;
  longitude: number;
  latitude: number;
  source_description: string | null;
  accuracy_meters: number | null;
  created_at: string;
}
export type GeoreferencingControlPointInsert = WithOptional<GeoreferencingControlPointRow, "id" | "source_description" | "accuracy_meters" | "created_at">;

// ---------------------------------------------------------------------------
// Tasks, notifications, audit
// ---------------------------------------------------------------------------

export type TaskStatus = "open" | "in_progress" | "done" | "cancelled";
export type TaskPriority = "low" | "normal" | "high";

export type TaskRow = {
  id: string;
  family_id: string;
  title: string;
  description: string | null;
  related_entity_type: string | null;
  related_entity_id: string | null;
  assigned_to: string | null;
  due_date: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
export type TaskInsert = WithOptional<
  TaskRow,
  "id" | "description" | "related_entity_type" | "related_entity_id" | "assigned_to" | "due_date" | "status" | "priority" | "created_by" | "created_at" | "updated_at"
>;
export type TaskUpdate = Partial<TaskInsert>;

export type NotificationRow = {
  id: string;
  family_id: string;
  user_id: string;
  title: string;
  body: string | null;
  notification_type: string;
  related_entity_type: string | null;
  related_entity_id: string | null;
  read_at: string | null;
  created_at: string;
}
export type NotificationInsert = WithOptional<NotificationRow, "id" | "body" | "related_entity_type" | "related_entity_id" | "read_at" | "created_at">;

export type AuditLogRow = {
  id: string;
  family_id: string | null;
  actor_user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  before_summary: Json;
  after_summary: Json;
  created_at: string;
}

export type GenericRelationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne?: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

type Table<Row, Insert, Update = Partial<Insert>, Rel extends GenericRelationship[] = []> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: Rel;
};

// Foreign keys that the app's nested `select()` embeds rely on (PostgREST
// can only embed a related table when it can see the key here).
type Fk<Name extends string, Column extends string, Referenced extends string> = [
  { foreignKeyName: Name; columns: [Column]; isOneToOne: false; referencedRelation: Referenced; referencedColumns: ["id"] },
];

export interface Database {
  public: {
    Tables: {
      families: Table<FamilyRow, FamilyInsert, FamilyUpdate>;
      profiles: Table<ProfileRow, ProfileInsert, ProfileUpdate>;
      family_memberships: Table<
        FamilyMembershipRow,
        FamilyMembershipInsert,
        FamilyMembershipUpdate,
        [
          ...Fk<"family_memberships_family_id_fkey", "family_id", "families">,
          ...Fk<"family_memberships_user_id_fkey", "user_id", "profiles">,
        ]
      >;
      family_people: Table<FamilyPersonRow, FamilyPersonInsert, FamilyPersonUpdate>;
      states: Table<StateRow, StateInsert>;
      districts: Table<DistrictRow, DistrictInsert>;
      subdivisions: Table<SubdivisionRow, SubdivisionInsert>;
      anchals: Table<AnchalRow, AnchalInsert>;
      halkas: Table<HalkaRow, HalkaInsert>;
      mauzas: Table<MauzaRow, MauzaInsert, MauzaUpdate>;
      khatas: Table<KhataRow, KhataInsert, KhataUpdate>;
      khatiyan_records: Table<KhatiyanRecordRow, KhatiyanRecordInsert, KhatiyanRecordUpdate>;
      land_parcels: Table<
        LandParcelRow,
        LandParcelInsert,
        LandParcelUpdate,
        [...Fk<"land_parcels_mauza_id_fkey", "mauza_id", "mauzas">, ...Fk<"land_parcels_khata_id_fkey", "khata_id", "khatas">]
      >;
      parcel_relationships: Table<ParcelRelationshipRow, ParcelRelationshipInsert>;
      deeds: Table<DeedRow, DeedInsert, DeedUpdate>;
      deed_parties: Table<DeedPartyRow, DeedPartyInsert>;
      deed_parcels: Table<DeedParcelRow, DeedParcelInsert, Partial<DeedParcelInsert>, Fk<"deed_parcels_parcel_id_fkey", "parcel_id", "land_parcels">>;
      ownership_interests: Table<
        OwnershipInterestRow,
        OwnershipInterestInsert,
        OwnershipInterestUpdate,
        [
          ...Fk<"ownership_interests_parcel_id_fkey", "parcel_id", "land_parcels">,
          ...Fk<"ownership_interests_family_person_id_fkey", "family_person_id", "family_people">,
        ]
      >;
      land_events: Table<LandEventRow, LandEventInsert>;
      documents: Table<DocumentRow, DocumentInsert, DocumentUpdate>;
      document_links: Table<
        DocumentLinkRow,
        DocumentLinkInsert,
        Partial<DocumentLinkInsert>,
        Fk<"document_links_document_id_fkey", "document_id", "documents">
      >;
      document_versions: Table<DocumentVersionRow, DocumentVersionInsert>;
      jamabandi_records: Table<JamabandiRecordRow, JamabandiRecordInsert>;
      jamabandi_parcels: Table<
        JamabandiParcelRow,
        JamabandiParcelInsert,
        Partial<JamabandiParcelInsert>,
        Fk<"jamabandi_parcels_jamabandi_record_id_fkey", "jamabandi_record_id", "jamabandi_records">
      >;
      land_receipts: Table<LandReceiptRow, LandReceiptInsert>;
      lpc_applications: Table<LpcApplicationRow, LpcApplicationInsert, LpcApplicationUpdate>;
      lpc_application_parcels: Table<
        LpcApplicationParcelRow,
        LpcApplicationParcelInsert,
        Partial<LpcApplicationParcelInsert>,
        Fk<"lpc_application_parcels_lpc_application_id_fkey", "lpc_application_id", "lpc_applications">
      >;
      mutations: Table<MutationRow, MutationInsert>;
      mutation_parcels: Table<
        MutationParcelRow,
        MutationParcelInsert,
        Partial<MutationParcelInsert>,
        Fk<"mutation_parcels_mutation_id_fkey", "mutation_id", "mutations">
      >;
      correction_applications: Table<CorrectionApplicationRow, CorrectionApplicationInsert>;
      court_cases: Table<CourtCaseRow, CourtCaseInsert, CourtCaseUpdate>;
      case_parties: Table<CasePartyRow, CasePartyInsert>;
      case_parcels: Table<
        CaseParcelRow,
        CaseParcelInsert,
        Partial<CaseParcelInsert>,
        [...Fk<"case_parcels_case_id_fkey", "case_id", "court_cases">, ...Fk<"case_parcels_parcel_id_fkey", "parcel_id", "land_parcels">]
      >;
      case_events: Table<CaseEventRow, CaseEventInsert>;
      map_sheets: Table<MapSheetRow, MapSheetInsert>;
      parcel_geometries: Table<
        ParcelGeometryRow,
        ParcelGeometryInsert,
        Partial<ParcelGeometryInsert>,
        Fk<"parcel_geometries_parcel_id_fkey", "parcel_id", "land_parcels">
      >;
      georeferencing_control_points: Table<GeoreferencingControlPointRow, GeoreferencingControlPointInsert>;
      tasks: Table<TaskRow, TaskInsert, TaskUpdate>;
      notifications: Table<NotificationRow, NotificationInsert>;
      audit_logs: { Row: AuditLogRow; Insert: never; Update: never; Relationships: GenericRelationship[] };
    };
    Views: Record<string, never>;
    Functions: {
      create_family_with_owner: {
        Args: { family_name: string; language_code?: string };
        Returns: string;
      };
      invite_family_member: {
        Args: { p_family_id: string; p_email: string; p_role: string };
        Returns: string;
      };
      log_export_event: {
        Args: { p_family_id: string; p_action: string; p_entity_type: string };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
