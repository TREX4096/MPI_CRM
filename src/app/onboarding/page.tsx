import { redirect } from "next/navigation";
import { getFamilyContext } from "@/lib/family/context";
import { OnboardingForm } from "./onboarding-form";

export default async function OnboardingPage() {
  const { activeMemberships, memberships } = await getFamilyContext();

  if (activeMemberships.length > 0) {
    redirect("/app");
  }

  const pendingInvites = memberships.filter((m) => m.status === "invited");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4">
      <div className="w-full max-w-md space-y-6 text-center">
        <h1 className="text-xl font-semibold text-slate-900">No family workspace yet</h1>

        {pendingInvites.length > 0 ? (
          <p className="text-sm text-slate-600">
            You have a pending invite to {pendingInvites.map((m) => m.familyName).join(", ")}. Ask that
            family&apos;s admin to approve your membership — you will not see any records until then.
          </p>
        ) : (
          <p className="text-sm text-slate-600">
            Create a new family workspace to start recording land, documents and ownership, or ask an
            existing family admin to invite you to theirs.
          </p>
        )}

        <OnboardingForm />
      </div>
    </main>
  );
}
