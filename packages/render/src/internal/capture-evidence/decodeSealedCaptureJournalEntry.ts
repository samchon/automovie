import type { ISealedCaptureJournalEntry } from "./ISealedCaptureJournalEntry";

/**
 * A sealed entry decoded from its text, or null when the text is not JSON or
 * not an object with a string seal and an object entry. Only the parser's
 * `SyntaxError` is taken as null.
 */
export function decodeSealedCaptureJournalEntry(
  text: string,
): ISealedCaptureJournalEntry | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
  if (parsed === null || typeof parsed !== "object") return null;
  const {
    seal,
    entry,
  }: Partial<Record<keyof ISealedCaptureJournalEntry, unknown>> = parsed;
  return typeof seal === "string" && entry !== null && typeof entry === "object"
    ? (parsed as ISealedCaptureJournalEntry)
    : null;
}
