import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

export type CourseFileCo = {
  code: string;
  description: string;
  bloomLevel: string | null;
  status: string;
};

export type CourseFileAttainment = {
  coCode: string;
  achievementPercent: string;
  attainmentLevel: number;
};

export type CourseFileOffering = {
  sessionName: string;
  sectionName: string | null;
  studentCount: number;
  assessmentCount: number;
};

export function CourseFileReport({
  institution,
  subjectName,
  subjectCode,
  programmeName,
  credits,
  cos,
  poMapping,
  psoMapping,
  attainment,
  offerings,
}: {
  institution: InstitutionInfo;
  subjectName: string;
  subjectCode: string;
  programmeName: string;
  credits: string;
  cos: CourseFileCo[];
  poMapping: { coRows: { code: string }[]; outcomeCodes: { code: string }[]; cellValues: Record<string, number> } | null;
  psoMapping: { coRows: { code: string }[]; outcomeCodes: { code: string }[]; cellValues: Record<string, number> } | null;
  attainment: CourseFileAttainment[];
  offerings: CourseFileOffering[];
}) {
  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle="Subject Course File"
      contextLines={[`Subject: ${subjectCode} — ${subjectName}`, `Programme: ${programmeName}`, `Credits: ${credits}`]}
      signatureLabels={["Faculty", "HOD", "Principal"]}
    >
      <View style={pdfStyles.section}>
        <Text style={pdfStyles.sectionTitle}>Course Outcomes</Text>
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={pdfStyles.tableHeaderCell}>Code</Text>
            <Text style={[pdfStyles.tableHeaderCell, { flex: 3 }]}>Description</Text>
            <Text style={pdfStyles.tableHeaderCell}>Bloom</Text>
            <Text style={pdfStyles.tableHeaderCell}>Status</Text>
          </View>
          {cos.map((co) => (
            <View key={co.code} style={pdfStyles.tableRow}>
              <Text style={pdfStyles.tableCell}>{co.code}</Text>
              <Text style={[pdfStyles.tableCell, { flex: 3 }]}>{co.description}</Text>
              <Text style={pdfStyles.tableCell}>{co.bloomLevel ?? "—"}</Text>
              <Text style={pdfStyles.tableCell}>{co.status}</Text>
            </View>
          ))}
        </View>
      </View>

      {poMapping ? (
        <View style={pdfStyles.section}>
          <Text style={pdfStyles.sectionTitle}>CO-PO Mapping</Text>
          <View style={pdfStyles.table}>
            <View style={pdfStyles.tableHeaderRow}>
              <Text style={pdfStyles.tableHeaderCell}>CO \ PO</Text>
              {poMapping.outcomeCodes.map((o) => (
                <Text key={o.code} style={pdfStyles.tableHeaderCell}>
                  {o.code}
                </Text>
              ))}
            </View>
            {poMapping.coRows.map((co) => (
              <View key={co.code} style={pdfStyles.tableRow}>
                <Text style={pdfStyles.tableCell}>{co.code}</Text>
                {poMapping!.outcomeCodes.map((o) => (
                  <Text key={o.code} style={pdfStyles.tableCell}>
                    {poMapping!.cellValues[`${co.code}:${o.code}`] ?? 0}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {psoMapping ? (
        <View style={pdfStyles.section}>
          <Text style={pdfStyles.sectionTitle}>CO-PSO Mapping</Text>
          <View style={pdfStyles.table}>
            <View style={pdfStyles.tableHeaderRow}>
              <Text style={pdfStyles.tableHeaderCell}>CO \ PSO</Text>
              {psoMapping.outcomeCodes.map((o) => (
                <Text key={o.code} style={pdfStyles.tableHeaderCell}>
                  {o.code}
                </Text>
              ))}
            </View>
            {psoMapping.coRows.map((co) => (
              <View key={co.code} style={pdfStyles.tableRow}>
                <Text style={pdfStyles.tableCell}>{co.code}</Text>
                {psoMapping!.outcomeCodes.map((o) => (
                  <Text key={o.code} style={pdfStyles.tableCell}>
                    {psoMapping!.cellValues[`${co.code}:${o.code}`] ?? 0}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {attainment.length > 0 ? (
        <View style={pdfStyles.section}>
          <Text style={pdfStyles.sectionTitle}>CO Attainment (latest)</Text>
          <View style={pdfStyles.table}>
            <View style={pdfStyles.tableHeaderRow}>
              <Text style={pdfStyles.tableHeaderCell}>CO</Text>
              <Text style={pdfStyles.tableHeaderCell}>Achievement %</Text>
              <Text style={pdfStyles.tableHeaderCell}>Level</Text>
            </View>
            {attainment.map((a) => (
              <View key={a.coCode} style={pdfStyles.tableRow}>
                <Text style={pdfStyles.tableCell}>{a.coCode}</Text>
                <Text style={pdfStyles.tableCell}>{a.achievementPercent}%</Text>
                <Text style={pdfStyles.tableCell}>{a.attainmentLevel}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={pdfStyles.section}>
        <Text style={pdfStyles.sectionTitle}>Offerings</Text>
        <View style={pdfStyles.table}>
          <View style={pdfStyles.tableHeaderRow}>
            <Text style={pdfStyles.tableHeaderCell}>Session</Text>
            <Text style={pdfStyles.tableHeaderCell}>Section</Text>
            <Text style={pdfStyles.tableHeaderCell}>Students</Text>
            <Text style={pdfStyles.tableHeaderCell}>Assessments</Text>
          </View>
          {offerings.map((o, index) => (
            <View key={index} style={pdfStyles.tableRow}>
              <Text style={pdfStyles.tableCell}>{o.sessionName}</Text>
              <Text style={pdfStyles.tableCell}>{o.sectionName ?? "All"}</Text>
              <Text style={pdfStyles.tableCell}>{o.studentCount}</Text>
              <Text style={pdfStyles.tableCell}>{o.assessmentCount}</Text>
            </View>
          ))}
        </View>
      </View>
    </BrandedReportDocument>
  );
}
