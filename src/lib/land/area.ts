/**
 * Converts a recorded area to square metres only for units with a single,
 * unambiguous, universally-agreed definition. Units such as Bigha, Katha,
 * Dhur or Lessa vary by region/era in Bihar land records and must never be
 * auto-converted (plan.md section 1: "Never assume a local unit conversion").
 * "Decimal" is included because it has one standard meaning across Bihar
 * revenue records: 1/100 of an acre.
 */

const SQM_PER_UNIT: Record<string, number> = {
  square_meter: 1,
  square_metre: 1,
  sqm: 1,
  square_feet: 0.09290304,
  sqft: 0.09290304,
  acre: 4046.8564224,
  hectare: 10000,
  decimal: 40.468564224, // 1 decimal = 1/100 acre, standard in Bihar revenue records.
};

export function normalizeAreaUnit(unit: string): string {
  return unit.trim().toLowerCase().replaceAll(" ", "_");
}

export interface AreaConversionResult {
  areaSqm: number | null;
  convertible: boolean;
}

export function convertAreaToSqm(value: number | null | undefined, unit: string | null | undefined): AreaConversionResult {
  if (value === null || value === undefined || !unit) {
    return { areaSqm: null, convertible: false };
  }
  if (!Number.isFinite(value) || value < 0) {
    return { areaSqm: null, convertible: false };
  }

  const factor = SQM_PER_UNIT[normalizeAreaUnit(unit)];
  if (factor === undefined) {
    return { areaSqm: null, convertible: false };
  }

  return { areaSqm: value * factor, convertible: true };
}

export const CONVERTIBLE_AREA_UNITS = Object.keys(SQM_PER_UNIT);
