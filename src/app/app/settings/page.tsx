import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { SettingsForm } from "./settings-form";

export default async function SettingsPage() {
  const { supabase, current } = await requireFamilyContext();
  const isAdmin = current.role === "super_admin" || current.role === "family_admin";

  const { data: family } = await supabase
    .from("families")
    .select("name, default_language")
    .eq("id", current.familyId)
    .single();

  return (
    <div>
      <PageHeader title="Settings" description="Workspace-level settings. Only admins can change these." />
      <SettingsForm name={family?.name ?? current.familyName} defaultLanguage={family?.default_language ?? "en"} readOnly={!isAdmin} />
    </div>
  );
}
