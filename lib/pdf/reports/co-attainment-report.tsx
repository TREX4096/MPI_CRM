import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

export type CoAttainmentRow = {
  code: string;
  description: string;
  achievementPercent: string;
  attainmentLevel: number;
  approvalState: string;
  policyVersionLabel: string;
  calculatedAt: string;
};

export function CoAttainmentReport({
  institution,
  subjectName,
  subjectCode,
  programmeName,
  rows,
}: {
  institution: InstitutionInfo;
  subjectName: string;
  subjectCode: string;
  programmeName: string;
  rows: CoAttainmentRow[];
}) {
  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle="Course Outcome (CO) Attainment Report"
      contextLines={[`Programme: ${programmeName}`, `Subject: ${subjectCode} — ${subjectName}`]}
      reportVersion={rows[0]?.policyVersionLabel ? `Policy ${rows[0].policyVersionLabel}` : undefined}
      signatureLabels={["Faculty", "HOD", "Principal"]}
    >
      <View style={pdfStyles.section}>
        <Text style={pdfStyles.sectionTitle}>CO Achievement</Text>
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={pdfStyles.tableHeaderCell}>CO</Text>
            <Text style={[pdfStyles.tableHeaderCell, { flex: 3 }]}>Description</Text>
            <Text style={pdfStyles.tableHeaderCell}>Achievement %</Text>
            <Text style={pdfStyles.tableHeaderCell}>Level</Text>
            <Text style={pdfStyles.tableHeaderCell}>Status</Text>
          </View>
          {rows.map((row) => (
            <View key={row.code} style={pdfStyles.tableRow}>
              <Text style={pdfStyles.tableCell}>{row.code}</Text>
              <Text style={[pdfStyles.tableCell, { flex: 3 }]}>{row.description}</Text>
              <Text style={pdfStyles.tableCell}>{row.achievementPercent}%</Text>
              <Text style={pdfStyles.tableCell}>{row.attainmentLevel}</Text>
              <Text style={pdfStyles.tableCell}>{row.approvalState}</Text>
            </View>
          ))}
        </View>
        <Text style={pdfStyles.policyNote}>
          Formula (PLAN.md 14.2): CO Achievement % = (eligible students meeting the approved
          target / eligible assessed students) x 100. Calculated{" "}
          {rows[0]?.calculatedAt ?? "—"} against policy version {rows[0]?.policyVersionLabel ?? "—"}.
        </Text>
      </View>
    </BrandedReportDocument>
  );
}
