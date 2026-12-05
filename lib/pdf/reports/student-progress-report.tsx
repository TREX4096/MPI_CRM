import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

export type StudentProgressRow = {
  subjectCode: string;
  subjectName: string;
  sessionName: string;
  attendancePercent: string;
  results: { assessmentName: string; totalMarks: string; maxMarks: string }[];
};

export function StudentProgressReport({
  institution,
  studentName,
  admissionNumber,
  programmeName,
  rows,
}: {
  institution: InstitutionInfo;
  studentName: string;
  admissionNumber: string;
  programmeName: string;
  rows: StudentProgressRow[];
}) {
  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle="Student Academic Progress Report"
      contextLines={[`Student: ${studentName} (${admissionNumber})`, `Programme: ${programmeName}`]}
      signatureLabels={["Faculty", "HOD"]}
    >
      <View style={pdfStyles.section}>
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={[pdfStyles.tableHeaderCell, { flex: 2 }]}>Subject</Text>
            <Text style={pdfStyles.tableHeaderCell}>Session</Text>
            <Text style={pdfStyles.tableHeaderCell}>Attendance</Text>
            <Text style={[pdfStyles.tableHeaderCell, { flex: 2 }]}>Released results</Text>
          </View>
          {rows.map((row, index) => (
            <View key={index} style={pdfStyles.tableRow}>
              <Text style={[pdfStyles.tableCell, { flex: 2 }]}>
                {row.subjectCode} — {row.subjectName}
              </Text>
              <Text style={pdfStyles.tableCell}>{row.sessionName}</Text>
              <Text style={pdfStyles.tableCell}>{row.attendancePercent}</Text>
              <Text style={[pdfStyles.tableCell, { flex: 2 }]}>
                {row.results.length === 0
                  ? "—"
                  : row.results
                      .map((r) => `${r.assessmentName}: ${r.totalMarks}/${r.maxMarks}`)
                      .join("; ")}
              </Text>
            </View>
          ))}
        </View>
        <Text style={pdfStyles.policyNote}>
          Attendance is across all recorded sessions for that subject offering. Only assessments
          with status APPROVED (results released) are listed.
        </Text>
      </View>
    </BrandedReportDocument>
  );
}
