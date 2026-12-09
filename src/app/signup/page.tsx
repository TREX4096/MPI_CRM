"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUpAction } from "@/lib/auth/actions";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { LanguageSwitcher } from "@/components/language-switcher";

export default function SignUpPage() {
  const { dict } = useLanguage();
  const [state, formAction, pending] = useActionState(signUpAction, { error: null });

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-4">
      <div className="absolute right-4 top-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-slate-900">{dict.app.name}</h1>
          <p className="mt-1 text-sm text-slate-500">{dict.auth.signUp}</p>
        </div>

        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">{dict.auth.signUpNotice}</p>

        <form action={formAction} className="space-y-4">
          <div>
            <label htmlFor="displayName" className="block text-sm font-medium text-slate-700">
              Name
            </label>
            <input
              id="displayName"
              name="displayName"
              type="text"
              required
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
            />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              {dict.auth.email}
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              {dict.auth.password}
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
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
            {dict.auth.signUpCta}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500">
          <Link href="/login" className="underline hover:text-slate-700">
            {dict.auth.haveAccount}
          </Link>
        </p>
      </div>
    </main>
  );
}
