import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

export function AssessmentMarksReport({
  institution,
  subjectName,
  subjectCode,
  assessmentName,
  categoryName,
  maxMarks,
  questionCodes,
  rows,
}: {
  institution: InstitutionInfo;
  subjectName: string;
  subjectCode: string;
  assessmentName: string;
  categoryName: string;
  maxMarks: string;
  questionCodes: string[];
  rows: {
    studentName: string;
    admissionNumber: string;
    status: string;
    totalMarks: string;
    questionMarks: Record<string, string>;
  }[];
}) {
  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle="Question-wise Marks"
      contextLines={[
        `Subject: ${subjectCode} — ${subjectName}`,
        `Assessment: ${assessmentName} (${categoryName}) · Max ${maxMarks}`,
      ]}
      signatureLabels={["Faculty", "HOD"]}
    >
      <View style={pdfStyles.section}>
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={[pdfStyles.tableHeaderCell, { flex: 2 }]}>Student</Text>
            <Text style={pdfStyles.tableHeaderCell}>Admission No.</Text>
            {questionCodes.map((q) => (
              <Text key={q} style={pdfStyles.tableHeaderCell}>
                {q}
              </Text>
            ))}
            <Text style={pdfStyles.tableHeaderCell}>Total</Text>
            <Text style={pdfStyles.tableHeaderCell}>Status</Text>
          </View>
          {rows.map((row) => (
            <View key={row.admissionNumber} style={pdfStyles.tableRow}>
              <Text style={[pdfStyles.tableCell, { flex: 2 }]}>{row.studentName}</Text>
              <Text style={pdfStyles.tableCell}>{row.admissionNumber}</Text>
              {questionCodes.map((q) => (
                <Text key={q} style={pdfStyles.tableCell}>
                  {row.questionMarks[q] ?? "—"}
                </Text>
              ))}
              <Text style={pdfStyles.tableCell}>{row.totalMarks}</Text>
              <Text style={pdfStyles.tableCell}>{row.status}</Text>
            </View>
          ))}
        </View>
      </View>
    </BrandedReportDocument>
  );
}
