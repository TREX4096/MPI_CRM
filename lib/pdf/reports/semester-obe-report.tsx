import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

export type SemesterObeSubjectRow = {
  subjectCode: string;
  subjectName: string;
  coCount: number;
  avgAchievementPercent: string | null;
};

export function SemesterObeReport({
  institution,
  programmeName,
  semesterLabel,
  sessionName,
  rows,
  overallAveragePercent,
}: {
  institution: InstitutionInfo;
  programmeName: string;
  semesterLabel: string;
  sessionName: string;
  rows: SemesterObeSubjectRow[];
  overallAveragePercent: string | null;
}) {
  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle="Semester OBE Report"
      contextLines={[`Programme: ${programmeName}`, `Semester: ${semesterLabel}`, `Session: ${sessionName}`]}
      signatureLabels={["HOD", "Principal"]}
    >
      <View style={pdfStyles.section}>
        <Text style={pdfStyles.sectionTitle}>Subject-wise CO Attainment Summary</Text>
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={[pdfStyles.tableHeaderCell, { flex: 2 }]}>Subject</Text>
            <Text style={pdfStyles.tableHeaderCell}>COs</Text>
            <Text style={pdfStyles.tableHeaderCell}>Avg. Achievement %</Text>
          </View>
          {rows.map((row) => (
            <View key={row.subjectCode} style={pdfStyles.tableRow}>
              <Text style={[pdfStyles.tableCell, { flex: 2 }]}>
                {row.subjectCode} — {row.subjectName}
              </Text>
              <Text style={pdfStyles.tableCell}>{row.coCount}</Text>
              <Text style={pdfStyles.tableCell}>{row.avgAchievementPercent ?? "Not calculated"}</Text>
            </View>
          ))}
        </View>
        <Text style={pdfStyles.policyNote}>
          {overallAveragePercent
            ? `Semester-wide average CO achievement (across subjects with at least one calculated CO): ${overallAveragePercent}%.`
            : "No subject in this semester has calculated CO attainment yet."}{" "}
          This is a roll-up of each subject&apos;s own latest CO Attainment Report — see each
          subject&apos;s Course File for full CO-level, mapping and attainment detail.
        </Text>
      </View>
    </BrandedReportDocument>
  );
}
