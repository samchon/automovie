import type { AutoMovieDiagnosticNumber } from "@automovie/interface";

/**
 * Encode computed `NaN`, positive infinity and negative infinity as distinct
 * JSON strings.
 */
export function encodeRecoveryDiagnosticNumber(
  value: number,
): AutoMovieDiagnosticNumber {
  // Output encoding of a computed value into the Interface sentinel, not input validation.
  if (Object.is(value, NaN)) return "NaN";
  if (Math.abs(value) !== Infinity) return value;
  return value > 0 ? "+Infinity" : "-Infinity";
}
