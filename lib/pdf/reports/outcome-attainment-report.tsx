import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

export type OutcomeAttainmentRow = {
  code: string;
  directValue: string;
  indirectValue: string | null;
  finalValue: string;
  approvalState: string;
  policyVersionLabel: string;
  calculatedAt: string;
};

export function OutcomeAttainmentReport({
  institution,
  kind,
  programmeName,
  rows,
}: {
  institution: InstitutionInfo;
  kind: "PO" | "PSO";
  programmeName: string;
  rows: OutcomeAttainmentRow[];
}) {
  const label = kind === "PO" ? "Programme Outcome" : "Programme Specific Outcome";

  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle={`${label} (${kind}) Attainment Report`}
      contextLines={[`Programme: ${programmeName}`]}
      reportVersion={rows[0]?.policyVersionLabel ? `Policy ${rows[0].policyVersionLabel}` : undefined}
      signatureLabels={["OBE Coordinator", "HOD", "Principal"]}
    >
      <View style={pdfStyles.section}>
        <Text style={pdfStyles.sectionTitle}>{kind} Attainment</Text>
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={pdfStyles.tableHeaderCell}>{kind}</Text>
            <Text style={pdfStyles.tableHeaderCell}>Direct %</Text>
            <Text style={pdfStyles.tableHeaderCell}>Indirect %</Text>
            <Text style={pdfStyles.tableHeaderCell}>Final %</Text>
            <Text style={pdfStyles.tableHeaderCell}>Status</Text>
          </View>
          {rows.map((row) => (
            <View key={row.code} style={pdfStyles.tableRow}>
              <Text style={pdfStyles.tableCell}>{row.code}</Text>
              <Text style={pdfStyles.tableCell}>{row.directValue}%</Text>
              <Text style={pdfStyles.tableCell}>{row.indirectValue ? `${row.indirectValue}%` : "—"}</Text>
              <Text style={pdfStyles.tableCell}>{row.finalValue}%</Text>
              <Text style={pdfStyles.tableCell}>{row.approvalState}</Text>
            </View>
          ))}
        </View>
        <Text style={pdfStyles.policyNote}>
          Formula (PLAN.md 15.1, 15.3): {kind}_j = SUM(CO_i x mapping strength) / SUM(mapping
          strength), across every calculated course outcome mapped to this {kind}. Final = Direct
          x policy direct weight + Indirect x policy indirect weight, where indirect evidence
          (a feedback survey linked to this {kind}) exists; Direct alone otherwise. Calculated{" "}
          {rows[0]?.calculatedAt ?? "—"} against policy version {rows[0]?.policyVersionLabel ?? "—"}.
        </Text>
      </View>
    </BrandedReportDocument>
  );
}
