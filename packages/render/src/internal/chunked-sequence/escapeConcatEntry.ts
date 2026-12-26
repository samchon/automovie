/**
 * Escape one concat-list entry for a single-quoted file line. Because a
 * single-quoted token cannot contain `'`, each apostrophe closes the quote,
 * emits an escaped quote, and reopens it (`'` becomes `'\''`).
 */
export function escapeConcatEntry(name: string): string {
  return name.replace(/'/g, "'\\''");
}
