import { readInspectionNumber } from "./readInspectionNumber";

/**
 * A positive finite number, or null when the key is absent.
 */
export function readPositiveInspectionNumber(
  key: string,
  text: string | null | undefined,
): number | null {
  if (text === null || text === undefined) return null;
  const value: number | null = readInspectionNumber(text);
  if (value === null || value <= 0)
    throw new Error(`Inspection ${key} "${text}" is not a positive number`);
  return value;
}
