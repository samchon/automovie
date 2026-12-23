/**
 * Read the percent codes of a text once.
 *
 * @throws {Error} For a `%` that two hexadecimal digits do not follow, with
 *   its position, and for codes that are no UTF-8.
 */
export function unescapeInspectionText(text: string): string {
  const bad: number = text.search(/%(?![0-9A-Fa-f]{2})/u);
  if (bad !== -1)
    throw new Error(
      `Inspection text "${text}" has a % at position ${bad} without two hexadecimal digits; a % of a name is written %25`,
    );
  try {
    return decodeURIComponent(text);
  } catch (error) {
    throw new Error(
      `Inspection text "${text}" has percent codes that are no UTF-8`,
      { cause: error },
    );
  }
}
