/**
 * The number a text spells in `grammar`, or null when it spells none.
 */
export function spelledCapturePlanNumber(
  text: string,
  grammar: RegExp,
): number | null {
  const trimmed: string = text.trim();
  return grammar.test(trimmed) ? Number(trimmed) : null;
}
