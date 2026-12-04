import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

export function CoPoMappingReport({
  institution,
  subjectName,
  subjectCode,
  programmeName,
  frameworkVersionLabel,
  kind,
  coRows,
  outcomeCodes,
  cellValues,
}: {
  institution: InstitutionInfo;
  subjectName: string;
  subjectCode: string;
  programmeName: string;
  frameworkVersionLabel: string;
  kind: "PO" | "PSO";
  coRows: { id: string; code: string }[];
  outcomeCodes: { id: string; code: string }[];
  cellValues: Record<string, number>;
}) {
  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle={`CO-${kind} Mapping Matrix`}
      contextLines={[
        `Programme: ${programmeName}`,
        `Subject: ${subjectCode} — ${subjectName}`,
        `Framework version: ${frameworkVersionLabel}`,
      ]}
    >
      <View style={pdfStyles.section}>
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={pdfStyles.tableHeaderCell}>CO \ {kind}</Text>
            {outcomeCodes.map((o) => (
              <Text key={o.id} style={pdfStyles.tableHeaderCell}>
                {o.code}
              </Text>
            ))}
          </View>
          {coRows.map((co) => (
            <View key={co.id} style={pdfStyles.tableRow}>
              <Text style={pdfStyles.tableCell}>{co.code}</Text>
              {outcomeCodes.map((o) => (
                <Text key={o.id} style={pdfStyles.tableCell}>
                  {cellValues[`${co.id}:${o.id}`] ?? 0}
                </Text>
              ))}
            </View>
          ))}
        </View>
        <Text style={pdfStyles.policyNote}>
          Mapping strength (PLAN.md 11.1): 0 = none, 1 = low, 2 = medium, 3 = high.
        </Text>
      </View>
    </BrandedReportDocument>
  );
}
