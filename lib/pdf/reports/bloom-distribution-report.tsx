import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

const BLOOM_LEVELS = ["REMEMBER", "UNDERSTAND", "APPLY", "ANALYSE", "EVALUATE", "CREATE"] as const;

export type BloomDistributionRow = { level: string; coCount: number; questionCount: number };

export function BloomDistributionReport({
  institution,
  subjectName,
  subjectCode,
  programmeName,
  rows,
  totalCos,
  totalQuestions,
}: {
  institution: InstitutionInfo;
  subjectName: string;
  subjectCode: string;
  programmeName: string;
  rows: BloomDistributionRow[];
  totalCos: number;
  totalQuestions: number;
}) {
  const percent = (count: number, total: number) => (total > 0 ? `${Math.round((count / total) * 100)}%` : "—");

  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle="Bloom's Taxonomy Distribution Analysis"
      contextLines={[`Subject: ${subjectCode} — ${subjectName}`, `Programme: ${programmeName}`]}
    >
      <View style={pdfStyles.section}>
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={pdfStyles.tableHeaderCell}>Bloom Level</Text>
            <Text style={pdfStyles.tableHeaderCell}>COs</Text>
            <Text style={pdfStyles.tableHeaderCell}>CO %</Text>
            <Text style={pdfStyles.tableHeaderCell}>Questions</Text>
            <Text style={pdfStyles.tableHeaderCell}>Question %</Text>
          </View>
          {rows.map((row) => (
            <View key={row.level} style={pdfStyles.tableRow}>
              <Text style={pdfStyles.tableCell}>{row.level}</Text>
              <Text style={pdfStyles.tableCell}>{row.coCount}</Text>
              <Text style={pdfStyles.tableCell}>{percent(row.coCount, totalCos)}</Text>
              <Text style={pdfStyles.tableCell}>{row.questionCount}</Text>
              <Text style={pdfStyles.tableCell}>{percent(row.questionCount, totalQuestions)}</Text>
            </View>
          ))}
        </View>
        <Text style={pdfStyles.policyNote}>
          {totalCos} course outcome(s) and {totalQuestions} question(s) with a Bloom level set.
          Course outcomes or questions with no Bloom level assigned are not counted above.
        </Text>
      </View>
    </BrandedReportDocument>
  );
}

export { BLOOM_LEVELS };
