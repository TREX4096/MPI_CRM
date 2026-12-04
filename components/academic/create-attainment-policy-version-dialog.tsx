"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createAttainmentPolicyVersion,
  type SimpleFormState,
} from "@/app/(dashboard)/academic/programmes/[id]/attainment-actions";
import { useCloseDialogOnSuccess } from "@/lib/hooks/use-close-dialog-on-success";
import { ILLUSTRATIVE_DEFAULT_POLICY } from "@/lib/attainment/policy-defaults";

const initialState: SimpleFormState = { status: "idle" };
const d = ILLUSTRATIVE_DEFAULT_POLICY;
const levelOf = (n: number) => d.attainmentLevelBoundaries.find((b) => b.level === n)!.minPercent;

function TreatmentSelect({ name, defaultValue }: { name: string; defaultValue: string }) {
  return (
    <Select name={name} defaultValue={defaultValue}>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="EXCLUDE">Exclude from denominator</SelectItem>
        <SelectItem value="ZERO">Count as zero marks</SelectItem>
      </SelectContent>
    </Select>
  );
}

export function CreateAttainmentPolicyVersionDialog({ programmeId }: { programmeId: string }) {
  const [open, setOpen] = useState(false);
  const boundAction = createAttainmentPolicyVersion.bind(null, programmeId);
  const [state, action, pending] = useActionState(boundAction, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useCloseDialogOnSuccess(state.status, setOpen);

  useEffect(() => {
    if (state.status === "success") {
      toast.success("Policy version created as a draft. Approve it before using it to calculate.");
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <Plus />
        Add policy version
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form action={action}>
          <DialogHeader>
            <DialogTitle>Add attainment policy version</DialogTitle>
            <DialogDescription>
              Pre-filled with PLAN.md&apos;s own illustrative example values -- review and change
              every number before approving (PLAN.md 14.1-14.3, 15.3).
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="versionLabel">Version label</Label>
              <Input id="versionLabel" name="versionLabel" placeholder="e.g. v1" required />
              {fieldErrors.versionLabel?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="studentAchievementThresholdPercent">
                Student achievement threshold %
              </Label>
              <Input
                id="studentAchievementThresholdPercent"
                name="studentAchievementThresholdPercent"
                type="number"
                step="0.1"
                defaultValue={d.studentAchievementThresholdPercent}
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="level3MinPercent">Level 3 min %</Label>
                <Input
                  id="level3MinPercent"
                  name="level3MinPercent"
                  type="number"
                  step="0.1"
                  defaultValue={levelOf(3)}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="level2MinPercent">Level 2 min %</Label>
                <Input
                  id="level2MinPercent"
                  name="level2MinPercent"
                  type="number"
                  step="0.1"
                  defaultValue={levelOf(2)}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="level1MinPercent">Level 1 min %</Label>
                <Input
                  id="level1MinPercent"
                  name="level1MinPercent"
                  type="number"
                  step="0.1"
                  defaultValue={levelOf(1)}
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="minimumParticipationPercent">Minimum participation % (warning threshold)</Label>
              <Input
                id="minimumParticipationPercent"
                name="minimumParticipationPercent"
                type="number"
                step="0.1"
                defaultValue={d.minimumParticipationPercent}
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-2">
                <Label>Absent students</Label>
                <TreatmentSelect name="absentTreatment" defaultValue={d.absentTreatment} />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Exempted students</Label>
                <TreatmentSelect name="exemptedTreatment" defaultValue={d.exemptedTreatment} />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Not-assessed students</Label>
                <TreatmentSelect name="notAssessedTreatment" defaultValue={d.notAssessedTreatment} />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="directWeightPercent">Direct attainment weight % (rest is indirect)</Label>
              <Input
                id="directWeightPercent"
                name="directWeightPercent"
                type="number"
                step="1"
                defaultValue={d.directWeight * 100}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating..." : "Create draft version"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
