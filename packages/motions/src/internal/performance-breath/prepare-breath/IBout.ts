/**
 * One admitted bout: its start (`-Infinity` when under way since before the
 * film), its end and its recovery, seconds.
 */
export interface IBout {
  /**
   * Film second the bout starts.
   */
  start: number;

  /**
   * Film second the bout ends.
   */
  end: number;

  /**
   * Seconds the drive takes to recover.
   */
  recovery: number;

  /**
   * The cube root of its drive at a film second, at most the cube root of its
   * level: rising over `ONSET` from its start, full until it ends, falling over
   * its recovery. Linear between its knots.
   */
  drive: (t: number) => number;
}
