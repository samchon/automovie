/**
 * The non-empty items of a comma-separated text.
 */
export function list(text: string | null | undefined): string[] {
  return (text ?? "")
    .split(",")
    .map((item: string): string => item.trim())
    .filter((item: string): boolean => item !== "");
}
