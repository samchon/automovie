import type { Posture } from "./Posture";

/** One span of a repetition: a movement, the posture it reaches and its pause. */
export interface IExerciseSpan {
  /** The instant the movement starts. */
  leave: string;

  /** The instant the posture is reached. */
  arrive: string;

  /** Seconds of the movement, or of the tempo leg it takes a share of. */
  seconds: number;

  /** The share of `seconds` the movement takes; all of them when absent. */
  share?: number;

  /** Seconds the posture is held; none when absent. */
  hold?: number;

  /** The posture of each repetition, numbered from 1. */
  posture: (n: number) => Posture;
}
