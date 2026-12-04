import { Document, Page, View, Text, Image } from "@react-pdf/renderer";
import fs from "node:fs";
import path from "node:path";
import { pdfStyles } from "./styles";

const LOGO_PATH = path.join(process.cwd(), "public", "branding", "mpi-logo.png");
const logoBuffer = fs.existsSync(LOGO_PATH) ? fs.readFileSync(LOGO_PATH) : null;

export type InstitutionInfo = {
  legalName: string;
  shortName: string;
  address?: string | null;
};

/**
 * Shared branded wrapper for every report (PLAN.md 22.2: "Every official
 * PDF should support: MPI logo. Approved institution name... Report
 * title... Generation timestamp. Report version."). The header/footer
 * are `fixed`, so they repeat on every physical page react-pdf creates
 * when content overflows a single logical <Page> -- that's also how
 * page breaks get tested (PLAN.md 22.3), not a separate code path.
 */
export function BrandedReportDocument({
  institution,
  reportTitle,
  contextLines,
  reportVersion,
  children,
  signatureLabels,
}: {
  institution: InstitutionInfo;
  reportTitle: string;
  contextLines: string[];
  reportVersion?: string;
  children: React.ReactNode;
  signatureLabels?: string[];
}) {
  const generatedAt = new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

  return (
    <Document>
      <Page size="A4" style={pdfStyles.page} wrap>
        <View style={pdfStyles.header} fixed>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- this is @react-pdf/renderer's Image (a PDF node, not a DOM <img>); it has no alt prop */}
          {logoBuffer ? <Image style={pdfStyles.logo} src={logoBuffer} /> : null}
          <View style={pdfStyles.headerText}>
            <Text style={pdfStyles.institutionName}>{institution.legalName}</Text>
            {institution.address ? (
              <Text style={pdfStyles.institutionSub}>{institution.address}</Text>
            ) : null}
          </View>
        </View>

        <View>
          <Text style={pdfStyles.reportTitle}>{reportTitle}</Text>
          {contextLines.map((line) => (
            <Text key={line} style={pdfStyles.contextLine}>
              {line}
            </Text>
          ))}
        </View>

        {children}

        {signatureLabels && signatureLabels.length > 0 ? (
          <View style={pdfStyles.signatureRow}>
            {signatureLabels.map((label) => (
              <View key={label} style={pdfStyles.signatureBlock}>
                <View style={pdfStyles.signatureLine} />
                <Text>{label}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={pdfStyles.footer} fixed>
          <Text>
            Generated {generatedAt}
            {reportVersion ? ` · ${reportVersion}` : ""}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
}

export { pdfStyles };
export { View, Text };
