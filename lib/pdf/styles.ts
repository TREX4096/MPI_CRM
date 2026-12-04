import { StyleSheet } from "@react-pdf/renderer";

/**
 * Brand values sampled from the official logo (see app/globals.css's
 * header comment) -- same provisional-but-sampled status applies here:
 * review before relying on these for a document MPI will sign.
 */
export const BRAND = {
  burgundy: "#6E0C3B",
  gold: "#CFA34E",
  green: "#016837",
  text: "#25232A",
  muted: "#6B6872",
  border: "#E3E1E6",
};

export const pdfStyles = StyleSheet.create({
  page: {
    paddingTop: 90,
    paddingBottom: 60,
    paddingHorizontal: 36,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: BRAND.text,
  },
  header: {
    position: "absolute",
    top: 24,
    left: 36,
    right: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottom: `1px solid ${BRAND.border}`,
    paddingBottom: 10,
  },
  logo: { width: 40, height: 40 },
  headerText: { flexDirection: "column", gap: 2 },
  institutionName: { fontSize: 12, fontWeight: 700, color: BRAND.burgundy },
  institutionSub: { fontSize: 8, color: BRAND.muted },
  reportTitle: { fontSize: 14, fontWeight: 700, marginBottom: 2 },
  contextLine: { fontSize: 9, color: BRAND.muted, marginBottom: 1 },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: BRAND.muted,
    borderTop: `1px solid ${BRAND.border}`,
    paddingTop: 6,
  },
  section: { marginTop: 10, marginBottom: 10 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    marginBottom: 6,
    color: BRAND.burgundy,
  },
  table: { display: "flex", width: "auto", marginTop: 4 },
  tableRow: { flexDirection: "row" },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: BRAND.burgundy,
  },
  tableCell: {
    flex: 1,
    padding: 4,
    fontSize: 9,
    borderBottom: `0.5px solid ${BRAND.border}`,
  },
  tableHeaderCell: {
    flex: 1,
    padding: 4,
    fontSize: 9,
    color: "#FFFFFF",
    fontWeight: 700,
  },
  badgeText: { fontSize: 9, fontWeight: 700 },
  policyNote: {
    marginTop: 8,
    padding: 6,
    fontSize: 8,
    color: BRAND.muted,
    border: `0.5px solid ${BRAND.border}`,
    borderRadius: 2,
  },
  signatureRow: {
    marginTop: 30,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  signatureBlock: { width: "30%", alignItems: "center" },
  signatureLine: {
    borderTop: `0.5px solid ${BRAND.text}`,
    width: "100%",
    marginBottom: 4,
  },
});
