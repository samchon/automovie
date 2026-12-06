import type { CaptureJournalNumberSpelling } from "./CaptureJournalNumberSpelling";

/** Put each spelled number back where JSON left `null` or `0`. */
export function restoreCaptureJournalNumbers<T extends object>(
  content: T,
  numbers: readonly CaptureJournalNumberSpelling[],
): T {
  for (const [at, spelling] of numbers) {
    const parent: object = at
      .slice(0, -1)
      .reduce(
        (node: object, key: string | number): object => Reflect.get(node, key),
        content,
      );
    Reflect.set(parent, at.at(-1)!, Number(spelling));
  }
  return content;
}
