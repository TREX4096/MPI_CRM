import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

export type InstitutionalObeRow = {
  programmeName: string;
  avgPoFinalPercent: string | null;
  avgPsoFinalPercent: string | null;
  subjectsWithCoAttainment: number;
  totalSubjects: number;
};

export function InstitutionalObeReport({
  institution,
  rows,
}: {
  institution: InstitutionInfo;
  rows: InstitutionalObeRow[];
}) {
  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle="Consolidated Institutional OBE Report"
      contextLines={["Scope: all active programmes"]}
      signatureLabels={["OBE Coordinator", "Principal"]}
    >
      <View style={pdfStyles.section}>
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={[pdfStyles.tableHeaderCell, { flex: 2 }]}>Programme</Text>
            <Text style={pdfStyles.tableHeaderCell}>Avg. PO Final %</Text>
            <Text style={pdfStyles.tableHeaderCell}>Avg. PSO Final %</Text>
            <Text style={pdfStyles.tableHeaderCell}>Subjects w/ CO Attainment</Text>
          </View>
          {rows.map((row) => (
            <View key={row.programmeName} style={pdfStyles.tableRow}>
              <Text style={[pdfStyles.tableCell, { flex: 2 }]}>{row.programmeName}</Text>
              <Text style={pdfStyles.tableCell}>{row.avgPoFinalPercent ?? "—"}</Text>
              <Text style={pdfStyles.tableCell}>{row.avgPsoFinalPercent ?? "—"}</Text>
              <Text style={pdfStyles.tableCell}>
                {row.subjectsWithCoAttainment}/{row.totalSubjects}
              </Text>
            </View>
          ))}
        </View>
        <Text style={pdfStyles.policyNote}>
          Each programme&apos;s figures are a roll-up of its own latest PO/PSO attainment
          calculation run — see that programme&apos;s own OBE Report for CO-level and subject-wise
          detail.
        </Text>
      </View>
    </BrandedReportDocument>
  );
}
