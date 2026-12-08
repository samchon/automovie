/**
 * A number of the content JSON cannot spell: the keys and indices leading to
 * it, and `Infinity`, `-Infinity` or `-0`, which `Number` reads back.
 */
export type CaptureJournalNumberSpelling = [
  path: (string | number)[],
  spelling: string,
];
