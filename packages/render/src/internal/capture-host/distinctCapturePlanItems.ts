/**
 * The items of a key's text, refusing one given twice.
 */
export function distinctCapturePlanItems(
  key: string,
  text: string,
  values: string[],
): string[] {
  const seen: Set<string> = new Set();
  for (const value of values) {
    if (seen.has(value))
      throw new Error(`Capture ${key} "${text}" names "${value}" twice`);
    seen.add(value);
  }
  return values;
}
