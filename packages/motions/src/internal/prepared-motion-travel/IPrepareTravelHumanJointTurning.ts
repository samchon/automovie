/**
 * A track that turns the joint.
 */
export interface IPrepareTravelHumanJointTurning {
  /** Its window's first second. */
  start: number;

  /** Its last. */
  end: number;

  /** How far it can turn the joint over a span, radians; unbounded when absent. */
  turn: ((start: number, end: number) => number) | undefined;
}
