import en from "./dictionaries/en.json";
import hi from "./dictionaries/hi.json";

export const locales = ["en", "hi"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export const LANGUAGE_COOKIE = "preferred_language";

export const dictionaries = { en, hi } satisfies Record<Locale, unknown>;

export type Dictionary = typeof en;

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] as Dictionary;
}
