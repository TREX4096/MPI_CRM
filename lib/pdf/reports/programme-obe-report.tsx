import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

export type ProgrammeObeOutcomeRow = {
  code: string;
  directValue: string;
  indirectValue: string | null;
  finalValue: string;
};

export type ProgrammeObeSubjectRow = {
  subjectCode: string;
  subjectName: string;
  avgAchievementPercent: string | null;
};

export function ProgrammeObeReport({
  institution,
  programmeName,
  poRows,
  psoRows,
  subjectRows,
}: {
  institution: InstitutionInfo;
  programmeName: string;
  poRows: ProgrammeObeOutcomeRow[];
  psoRows: ProgrammeObeOutcomeRow[];
  subjectRows: ProgrammeObeSubjectRow[];
}) {
  const outcomeTable = (rows: ProgrammeObeOutcomeRow[], title: string, kind: string) => (
    <View style={pdfStyles.section}>
      <Text style={pdfStyles.sectionTitle}>{title}</Text>
      {rows.length === 0 ? (
        <Text style={pdfStyles.tableCell}>No {kind} attainment calculated yet.</Text>
      ) : (
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={pdfStyles.tableHeaderCell}>{kind}</Text>
            <Text style={pdfStyles.tableHeaderCell}>Direct %</Text>
            <Text style={pdfStyles.tableHeaderCell}>Indirect %</Text>
            <Text style={pdfStyles.tableHeaderCell}>Final %</Text>
          </View>
          {rows.map((row) => (
            <View key={row.code} style={pdfStyles.tableRow}>
              <Text style={pdfStyles.tableCell}>{row.code}</Text>
              <Text style={pdfStyles.tableCell}>{row.directValue}%</Text>
              <Text style={pdfStyles.tableCell}>{row.indirectValue ? `${row.indirectValue}%` : "—"}</Text>
              <Text style={pdfStyles.tableCell}>{row.finalValue}%</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle="Programme OBE Report"
      contextLines={[`Programme: ${programmeName}`]}
      signatureLabels={["OBE Coordinator", "HOD", "Principal"]}
    >
      {outcomeTable(poRows, "Programme Outcome (PO) Attainment", "PO")}
      {outcomeTable(psoRows, "Programme Specific Outcome (PSO) Attainment", "PSO")}

      <View style={pdfStyles.section}>
        <Text style={pdfStyles.sectionTitle}>Subject-wise CO Attainment (all semesters)</Text>
        {subjectRows.length === 0 ? (
          <Text style={pdfStyles.tableCell}>No subjects in this programme yet.</Text>
        ) : (
          <View style={pdfStyles.table}>
            <View style={pdfStyles.tableHeaderRow}>
              <Text style={[pdfStyles.tableHeaderCell, { flex: 2 }]}>Subject</Text>
              <Text style={pdfStyles.tableHeaderCell}>Avg. Achievement %</Text>
            </View>
            {subjectRows.map((row) => (
              <View key={row.subjectCode} style={pdfStyles.tableRow}>
                <Text style={[pdfStyles.tableCell, { flex: 2 }]}>
                  {row.subjectCode} — {row.subjectName}
                </Text>
                <Text style={pdfStyles.tableCell}>{row.avgAchievementPercent ?? "Not calculated"}</Text>
              </View>
            ))}
          </View>
        )}
        <Text style={pdfStyles.policyNote}>
          This is a roll-up of already-calculated results — see each PO/PSO&apos;s own attainment
          report, and each subject&apos;s Course File, for full calculation detail.
        </Text>
      </View>
    </BrandedReportDocument>
  );
}
