/**
 * A curve's segment.
 */
export interface IPrepareTravelHumanCurveSegment {
  /** Its first second. */
  start: number;

  /** Its last. */
  end: number;

  /** Each value's range between two seconds of it. */
  ranges: readonly ((start: number, end: number) => number)[];
}
