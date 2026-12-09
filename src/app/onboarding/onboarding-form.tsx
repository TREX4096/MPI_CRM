"use client";

import { useActionState } from "react";
import { createFamilyAction } from "@/lib/family/actions";

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState(createFamilyAction, { error: null });

  return (
    <form action={formAction} className="space-y-3 text-left">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-slate-700">
          Family workspace name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          minLength={2}
          placeholder="e.g. Sharma Family Land Records"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
        />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
      >
        Create family workspace
      </button>
    </form>
  );
}
