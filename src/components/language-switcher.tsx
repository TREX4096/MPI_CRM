"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { locales } from "@/lib/i18n/config";

const LABELS: Record<string, string> = { en: "English", hi: "हिन्दी" };

export function LanguageSwitcher() {
  const { locale, setLocale, dict } = useLanguage();

  return (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      <span className="sr-only">{dict.common.language}</span>
      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value as typeof locale)}
        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
        aria-label={dict.common.language}
      >
        {locales.map((value) => (
          <option key={value} value={value}>
            {LABELS[value]}
          </option>
        ))}
      </select>
    </label>
  );
}
