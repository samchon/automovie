import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";

/** A track's action-second window and optional weight keys in [0, 1]. */
export interface IHumanTrackKeys {
  /** The action second it starts to write. */
  start: number;

  /** The action second it stops. */
  end: number;

  /** Its weight's keys; full weight when absent. */
  weight?: readonly AutoMovieEngineMotionKeyCurve.IKey[];
}
