/**
 * Exact fraction arithmetic for ownership shares. Plan.md section 4.4
 * requires shares to be stored as numerator/denominator rather than binary
 * floating point, and requires a warning (never a hard block) when recorded
 * co-owner shares do not sum to 1 — an incomplete or unknown record must
 * still be entered.
 */

export interface Fraction {
  numerator: bigint;
  denominator: bigint;
}

function gcd(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) {
    [a, b] = [b, a % b];
  }
  return a === 0n ? 1n : a;
}

export function reduceFraction(f: Fraction): Fraction {
  if (f.denominator === 0n) {
    throw new Error("Fraction denominator cannot be zero");
  }
  const sign = f.denominator < 0n ? -1n : 1n;
  const num = f.numerator * sign;
  const den = f.denominator * sign;
  const divisor = gcd(num, den);
  return { numerator: num / divisor, denominator: den / divisor };
}

export function addFractions(a: Fraction, b: Fraction): Fraction {
  return reduceFraction({
    numerator: a.numerator * b.denominator + b.numerator * a.denominator,
    denominator: a.denominator * b.denominator,
  });
}

export function fractionEqualsOne(f: Fraction): boolean {
  const r = reduceFraction(f);
  return r.numerator === r.denominator;
}

export function fractionToDecimal(f: Fraction): number {
  return Number(f.numerator) / Number(f.denominator);
}

export interface OwnershipShareInput {
  shareNumerator: number | null;
  shareDenominator: number | null;
}

export type ShareTotalStatus = "complete" | "incomplete" | "over_allocated" | "unknown";

export interface ShareTotalSummary {
  status: ShareTotalStatus;
  totalAsDecimal: number | null;
  hasUnknownShares: boolean;
}

/**
 * Sums the known shares for a parcel's active ownership interests. Rows with
 * a missing numerator/denominator are counted as "unknown", never as zero,
 * and never block the total from being computed for the rows that are known.
 */
export function summarizeOwnershipShares(interests: OwnershipShareInput[]): ShareTotalSummary {
  const known = interests.filter(
    (i) => i.shareNumerator !== null && i.shareDenominator !== null && i.shareDenominator !== 0,
  );
  const hasUnknownShares = known.length !== interests.length;

  if (known.length === 0) {
    return { status: "unknown", totalAsDecimal: null, hasUnknownShares: true };
  }

  let total: Fraction = { numerator: 0n, denominator: 1n };
  for (const i of known) {
    total = addFractions(total, {
      numerator: BigInt(Math.round(i.shareNumerator as number)),
      denominator: BigInt(Math.round(i.shareDenominator as number)),
    });
  }

  const totalAsDecimal = fractionToDecimal(total);

  if (hasUnknownShares) {
    return { status: "unknown", totalAsDecimal, hasUnknownShares: true };
  }
  if (fractionEqualsOne(total)) {
    return { status: "complete", totalAsDecimal, hasUnknownShares: false };
  }
  return {
    status: totalAsDecimal > 1 ? "over_allocated" : "incomplete",
    totalAsDecimal,
    hasUnknownShares: false,
  };
}
