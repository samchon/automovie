import type { stretchedArm } from "./stretchedArm";

/** One arm of a form: how the elbow is carried and where the hand is. */
export interface IMartialArm {
  /** Held through the whole form, so that one arm keeps one carriage. */
  readonly elbow: stretchedArm.IProps["elbow"];

  /** The hand's place at each beat. */
  readonly places: readonly stretchedArm.IPlace[];
}
