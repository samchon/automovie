/**
 * A segment between two keys, or the one key's own.
 */
export interface ISegment {
  /** Its first second. */
  start: number;

  /** How long it lasts, seconds. */
  span: number;

  /** Its own degree. */
  degree: 0 | 3 | 5;
}
