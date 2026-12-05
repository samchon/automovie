/**
 * One solved embrace: the root's advance and shift on the planted feet, the
 * lean's pitch and roll, the head's turn, and the neck's flexion and side
 * bend.
 */
export interface IEmbraceFromBehindSolution {
  /**
   * The root's advance along the heading on the planted feet, metres.
   */
  advance: number;

  /**
   * The root's shift to the left on the planted feet, metres.
   */
  shift: number;

  /**
   * The forward lean from the hips, degrees.
   */
  pitch: number;

  /**
   * The side lean from the hips, degrees.
   */
  roll: number;

  /**
   * How far the body sinks on bent knees, metres.
   */
  sink: number;

  /**
   * The heels' raise, degrees: the rise onto the forefeet that lifts the
   * chin.
   */
  raise: number;

  /**
   * The head's turn, degrees.
   */
  twist: number;

  /**
   * The neck's flexion, degrees.
   */
  flexion: number;

  /**
   * The side bend over the neck and head, degrees.
   */
  tilt: number;

  /**
   * The neck's protraction, degrees: lower-neck flexion countered by
   * upper-neck extension.
   */
  protract: number;

  /**
   * The chin's distance from the shoulder at the solution, metres.
   */
  miss: number;
}
