/**
 * The trimmed non-empty items of a comma-separated text.
 */
export function capturePlanItems(text: string): string[] {
  return text
    .split(",")
    .map((item: string): string => item.trim())
    .filter((item: string): boolean => item !== "");
}
