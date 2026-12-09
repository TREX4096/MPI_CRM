import Link from "next/link";
import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export default async function DashboardPage() {
  const { supabase, current } = await requireFamilyContext();

  const [
    { data: parcels },
    { data: mauzas },
    { data: districts },
    { data: ownershipInterests },
    { data: documentLinks },
    { data: documents },
    { data: lpcFollowUps },
    { data: mutationFollowUps },
    { data: openCases },
    { data: recentAudit },
  ] = await Promise.all([
    supabase.from("land_parcels").select("id, area_sqm, parcel_status, mauza_id").eq("family_id", current.familyId),
    supabase.from("mauzas").select("id, name, district_id"),
    supabase.from("districts").select("id, name"),
    supabase
      .from("ownership_interests")
      .select("family_person_id, share_numerator, share_denominator, parcel_id, valid_until, family_people(full_name), land_parcels(area_sqm)")
      .eq("family_id", current.familyId)
      .is("valid_until", null),
    supabase.from("document_links").select("entity_id").eq("family_id", current.familyId).eq("entity_type", "land_parcel"),
    supabase.from("documents").select("verification_status").eq("family_id", current.familyId),
    supabase.from("lpc_applications").select("id, application_number, follow_up_date, status").eq("family_id", current.familyId).not("follow_up_date", "is", null).order("follow_up_date", { ascending: true }).limit(5),
    supabase.from("mutations").select("id, application_number, follow_up_date, status").eq("family_id", current.familyId).not("follow_up_date", "is", null).order("follow_up_date", { ascending: true }).limit(5),
    supabase.from("court_cases").select("id, case_number, current_status, next_hearing_date").eq("family_id", current.familyId).not("current_status", "eq", "closed").order("next_hearing_date", { ascending: true, nullsFirst: false }).limit(5),
    supabase.from("audit_logs").select("id, action, entity_type, created_at").eq("family_id", current.familyId).order("created_at", { ascending: false }).limit(8),
  ]);

  const parcelRows = parcels ?? [];
  const totalParcels = parcelRows.length;
  const totalKnownAreaSqm = parcelRows.reduce((sum, p) => sum + (p.area_sqm ?? 0), 0);
  const unknownAreaCount = parcelRows.filter((p) => p.area_sqm == null).length;

  const statusCounts: Record<string, number> = {};
  for (const p of parcelRows) statusCounts[p.parcel_status] = (statusCounts[p.parcel_status] ?? 0) + 1;

  const mauzaMap = new Map((mauzas ?? []).map((m) => [m.id, m]));
  const districtMap = new Map((districts ?? []).map((d) => [d.id, d.name]));

  const mauzaSummary = new Map<string, { name: string; count: number; area: number }>();
  for (const p of parcelRows) {
    const mauza = mauzaMap.get(p.mauza_id);
    const key = p.mauza_id;
    const entry = mauzaSummary.get(key) ?? { name: mauza?.name ?? "Unknown Mauza", count: 0, area: 0 };
    entry.count += 1;
    entry.area += p.area_sqm ?? 0;
    mauzaSummary.set(key, entry);
  }

  const districtSummary = new Map<string, { name: string; count: number }>();
  for (const p of parcelRows) {
    const mauza = mauzaMap.get(p.mauza_id);
    const districtId = mauza?.district_id ?? "unknown";
    const name = districtMap.get(districtId ?? "") ?? "Unknown district";
    const entry = districtSummary.get(districtId ?? "unknown") ?? { name, count: 0 };
    entry.count += 1;
    districtSummary.set(districtId ?? "unknown", entry);
  }

  const ownershipByPerson = new Map<string, { name: string; calculatedAreaSqm: number; hasUnknownShare: boolean }>();
  for (const oi of ownershipInterests ?? []) {
    const person = oi.family_people as { full_name: string } | null;
    const parcel = oi.land_parcels as { area_sqm: number | null } | null;
    const key = oi.family_person_id;
    const entry = ownershipByPerson.get(key) ?? { name: person?.full_name ?? "Unknown", calculatedAreaSqm: 0, hasUnknownShare: false };
    if (oi.share_numerator != null && oi.share_denominator && parcel?.area_sqm != null) {
      entry.calculatedAreaSqm += parcel.area_sqm * (oi.share_numerator / oi.share_denominator);
    } else {
      entry.hasUnknownShare = true;
    }
    ownershipByPerson.set(key, entry);
  }

  const linkedParcelIds = new Set((documentLinks ?? []).map((l) => l.entity_id));
  const parcelsWithDocuments = parcelRows.filter((p) => linkedParcelIds.has(p.id)).length;
  const parcelsMissingDocuments = totalParcels - parcelsWithDocuments;
  const pendingDocumentReviews = (documents ?? []).filter((d) => d.verification_status === "pending_review").length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description="This application is a family recordkeeping and monitoring tool, not a government land-record system or legal verification service."
        action={
          <a href="/app/exports/land-register" className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100">
            Export land register (CSV)
          </a>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Registered plots" value={String(totalParcels)} />
        <StatCard
          label="Total known area"
          value={`${totalKnownAreaSqm.toFixed(1)} m²`}
          hint={unknownAreaCount > 0 ? `${unknownAreaCount} plot(s) have unverified/unconverted area` : undefined}
        />
        <StatCard label="Pending document reviews" value={String(pendingDocumentReviews)} />
        <StatCard label="Plots with no documents" value={String(Math.max(parcelsMissingDocuments, 0))} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">Plot status</h2>
          <DataTable
            rows={Object.entries(statusCounts).map(([status, count]) => ({ id: status, status, count }))}
            emptyMessage="No plots recorded yet."
            columns={[
              { header: "Status", cell: (r) => r.status },
              { header: "Count", cell: (r) => r.count },
            ]}
          />
        </section>
        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">District-wise summary</h2>
          <DataTable
            rows={[...districtSummary.entries()].map(([id, v]) => ({ id, ...v }))}
            emptyMessage="No plots recorded yet."
            columns={[
              { header: "District", cell: (r) => r.name },
              { header: "Plots", cell: (r) => r.count },
            ]}
          />
        </section>
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Mauza-wise summary</h2>
        <DataTable
          rows={[...mauzaSummary.entries()].map(([id, v]) => ({ id, ...v }))}
          emptyMessage="No plots recorded yet."
          columns={[
            { header: "Mauza", cell: (r) => r.name },
            { header: "Plots", cell: (r) => r.count },
            { header: "Known area (m²)", cell: (r) => r.area.toFixed(1) },
          ]}
        />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Family-member-wise calculated share (approx.)</h2>
        <p className="mb-2 text-xs text-slate-400">
          This is the family&apos;s calculated undivided share, not an additional physical area — overlapping shares in the
          same plot are not counted as extra land.
        </p>
        <DataTable
          rows={[...ownershipByPerson.entries()].map(([id, v]) => ({ id, ...v }))}
          emptyMessage="No ownership interests recorded yet."
          columns={[
            { header: "Family member", cell: (r) => r.name },
            { header: "Calculated share area (m²)", cell: (r) => `${r.calculatedAreaSqm.toFixed(1)}${r.hasUnknownShare ? " (partial — some shares unknown)" : ""}` },
          ]}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">LPC & mutation follow-ups</h2>
          <DataTable
            rows={[...(lpcFollowUps ?? []).map((l) => ({ id: l.id, label: `LPC ${l.application_number ?? "—"}`, date: l.follow_up_date, status: l.status })), ...(mutationFollowUps ?? []).map((m) => ({ id: m.id, label: `Mutation ${m.application_number ?? "—"}`, date: m.follow_up_date, status: m.status }))]}
            emptyMessage="No follow-ups scheduled."
            columns={[
              { header: "Item", cell: (r) => r.label },
              { header: "Follow-up", cell: (r) => r.date },
              { header: "Status", cell: (r) => r.status.replaceAll("_", " ") },
            ]}
          />
        </section>
        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">Open court matters</h2>
          <DataTable
            rows={openCases ?? []}
            rowHref={(c) => `/app/legal/cases/${c.id}`}
            emptyMessage="No open court matters."
            columns={[
              { header: "Case", cell: (c) => c.case_number ?? "unknown" },
              { header: "Next hearing", cell: (c) => c.next_hearing_date ?? "—" },
              { header: "Status", cell: (c) => c.current_status.replaceAll("_", " ") },
            ]}
          />
        </section>
      </div>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Recent activity</h2>
          <Link href="/app/audit" className="text-xs text-blue-700 hover:underline">
            View full audit history
          </Link>
        </div>
        <DataTable
          rows={recentAudit ?? []}
          emptyMessage="No recent activity."
          columns={[
            { header: "When", cell: (a) => new Date(a.created_at).toLocaleString() },
            { header: "Action", cell: (a) => a.action },
            { header: "Entity", cell: (a) => a.entity_type },
          ]}
        />
      </section>
    </div>
  );
}
