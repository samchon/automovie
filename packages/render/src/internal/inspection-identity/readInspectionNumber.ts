import { NUMERIC } from "./NUMERIC";

/**
 * Read a numeric literal within the safe integer magnitude, or null.
 */
export function readInspectionNumber(text: string): number | null {
  if (!NUMERIC.test(text)) return null;

  const value: number = Number(text);
  return Math.abs(value) <= Number.MAX_SAFE_INTEGER ? value : null;
}
