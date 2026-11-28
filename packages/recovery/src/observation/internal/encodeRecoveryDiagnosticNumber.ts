import type { AutoMovieDiagnosticNumber } from "@automovie/interface";

/*
 * Encode an already computed number without changing its numerical owner.
 * This serializes output into the Interface sentinels and admits nothing: JSON
 * would otherwise turn a computed NaN into the separate unavailable null.
 */
export function encodeRecoveryDiagnosticNumber(
  value: number,
): AutoMovieDiagnosticNumber {
  // Output encoding of a computed value into the Interface sentinel, not input validation.
  if (Number.isNaN(value)) return "NaN";
  if (Math.abs(value) !== Infinity) return value;
  return value > 0 ? "+Infinity" : "-Infinity";
}
