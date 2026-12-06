/**
 * A view text as a file-name part: runs of other characters than letters,
 * digits, `_` and `-` become `_`.
 */
export function captureFileSlug(text: string): string {
  return text.replace(/[^A-Za-z0-9_-]+/gu, "_");
}
