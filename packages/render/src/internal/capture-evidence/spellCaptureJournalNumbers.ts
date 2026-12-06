import type { CaptureJournalNumberSpelling } from "./CaptureJournalNumberSpelling";

/**
 * The numbers of the content JSON would spell as another value. This spells
 * them, it does not refuse them: `Infinity` keeps its IEEE meaning through
 * the journal. The walk follows what `JSON.stringify` writes, an array's
 * items and an object's own members.
 */
export function spellCaptureJournalNumbers(
  content: object,
): CaptureJournalNumberSpelling[] {
  const spelled: CaptureJournalNumberSpelling[] = [];
  function visit(value: unknown, at: (string | number)[]): void {
    if (typeof value === "number") {
      if (Object.is(value, -0)) spelled.push([at, "-0"]);
      else if (value === Infinity || value === -Infinity)
        spelled.push([at, String(value)]);
    } else if (Array.isArray(value))
      value.forEach((item: unknown, index: number): void =>
        visit(item, [...at, index]),
      );
    else if (value !== null && typeof value === "object")
      for (const [key, item] of Object.entries(value))
        visit(item, [...at, key]);
  }
  visit(content, []);
  return spelled;
}
