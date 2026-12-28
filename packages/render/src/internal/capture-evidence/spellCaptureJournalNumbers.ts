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
  const path: (string | number)[] = [];
  function visit(value: unknown): void {
    if (typeof value === "number") {
      if (Object.is(value, -0)) spelled.push([path.slice(), "-0"]);
      else if (value === Infinity || value === -Infinity)
        spelled.push([path.slice(), String(value)]);
    } else if (Array.isArray(value)) {
      for (let index: number = 0; index < value.length; ++index) {
        path.push(index);
        visit(value[index]);
        path.pop();
      }
    } else if (value !== null && typeof value === "object") {
      const record: Record<string, unknown> = value as Record<string, unknown>;
      for (const key in record) {
        if (!Object.prototype.hasOwnProperty.call(record, key)) continue;
        path.push(key);
        visit(record[key]);
        path.pop();
      }
    }
  }
  visit(content);
  return spelled;
}
