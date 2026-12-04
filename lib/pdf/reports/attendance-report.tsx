import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

export function AttendanceReport({
  institution,
  subjectName,
  subjectCode,
  sessionName,
  sessionDates,
  rows,
}: {
  institution: InstitutionInfo;
  subjectName: string;
  subjectCode: string;
  sessionName: string;
  sessionDates: string[];
  rows: { studentName: string; admissionNumber: string; percent: string; byDate: Record<string, string> }[];
}) {
  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle="Attendance Report"
      contextLines={[`Subject: ${subjectCode} — ${subjectName}`, `Session: ${sessionName}`]}
      signatureLabels={["Faculty", "HOD"]}
    >
      <View style={pdfStyles.section}>
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={[pdfStyles.tableHeaderCell, { flex: 2 }]}>Student</Text>
            <Text style={pdfStyles.tableHeaderCell}>Admission No.</Text>
            {sessionDates.map((d) => (
              <Text key={d} style={pdfStyles.tableHeaderCell}>
                {d}
              </Text>
            ))}
            <Text style={pdfStyles.tableHeaderCell}>%</Text>
          </View>
          {rows.map((row) => (
            <View key={row.admissionNumber} style={pdfStyles.tableRow}>
              <Text style={[pdfStyles.tableCell, { flex: 2 }]}>{row.studentName}</Text>
              <Text style={pdfStyles.tableCell}>{row.admissionNumber}</Text>
              {sessionDates.map((d) => (
                <Text key={d} style={pdfStyles.tableCell}>
                  {row.byDate[d] ?? "—"}
                </Text>
              ))}
              <Text style={pdfStyles.tableCell}>{row.percent}%</Text>
            </View>
          ))}
        </View>
      </View>
    </BrandedReportDocument>
  );
}
