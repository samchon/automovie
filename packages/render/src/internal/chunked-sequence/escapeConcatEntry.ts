/**
 * Escape one concat-demuxer entry for its single-quoted file line. A quoted
 * string cannot contain `'`, so each apostrophe closes the quote, emits an
 * escaped quote, and reopens it (`'` becomes `'\''`), the grammar ffmpeg's
 * `av_get_token` parses.
 */
export function escapeConcatEntry(name: string): string {
  return name.replace(/'/g, "'\\''");
}
