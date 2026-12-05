import { BrandedReportDocument, View, Text, pdfStyles, type InstitutionInfo } from "../branded-report";

export type ImprovementReportEvidence = { actionTaken: string; verified: boolean };
export type ImprovementReportAction = { description: string; evidence: ImprovementReportEvidence[] };
export type ImprovementReportPlan = {
  objective: string;
  proposedAction: string;
  status: string;
  actions: ImprovementReportAction[];
};
export type ImprovementReportJustification = {
  observation: string;
  reason: string | null;
  status: string;
  facultyName: string;
  hodName: string | null;
  plans: ImprovementReportPlan[];
};
export type ImprovementReportCo = {
  coCode: string;
  justifications: ImprovementReportJustification[];
};

export function ImprovementReport({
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
  rows: ImprovementReportCo[];
}) {
  return (
    <BrandedReportDocument
      institution={institution}
      reportTitle="Justification, Proposed Planning & Completion Report"
      contextLines={[`Subject: ${subjectCode} — ${subjectName}`, `Programme: ${programmeName}`]}
      signatureLabels={["Faculty", "HOD"]}
    >
      {rows.map((co) => (
        <View key={co.coCode} style={pdfStyles.section}>
          <Text style={pdfStyles.sectionTitle}>{co.coCode}</Text>
          {co.justifications.map((j, jIndex) => (
            <View key={jIndex} style={{ marginBottom: 8 }}>
              <Text style={pdfStyles.policyNote}>
                Justification ({j.status}) — by {j.facultyName}
                {j.hodName ? `, reviewed by ${j.hodName}` : ""}
              </Text>
              <Text style={pdfStyles.tableCell}>Observation: {j.observation}</Text>
              {j.reason ? <Text style={pdfStyles.tableCell}>Reason: {j.reason}</Text> : null}

              {j.plans.map((plan, pIndex) => (
                <View key={pIndex} style={{ marginLeft: 12, marginTop: 4 }}>
                  <Text style={pdfStyles.tableCell}>
                    Plan ({plan.status}): {plan.objective} — {plan.proposedAction}
                  </Text>
                  {plan.actions.map((action, aIndex) => (
                    <View key={aIndex} style={{ marginLeft: 12 }}>
                      <Text style={pdfStyles.tableCell}>Action: {action.description}</Text>
                      {action.evidence.map((ev, eIndex) => (
                        <Text key={eIndex} style={[pdfStyles.tableCell, { marginLeft: 12 }]}>
                          Evidence {ev.verified ? "(verified)" : "(pending verification)"}:{" "}
                          {ev.actionTaken}
                        </Text>
                      ))}
                    </View>
                  ))}
                </View>
              ))}
            </View>
          ))}
        </View>
      ))}
    </BrandedReportDocument>
  );
}
