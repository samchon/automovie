import { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";

/**
 * A path through key coordinates (`prepareViaPoints`): its coordinates at a
 * second and each coordinate's prepared range certificate.
 */
export interface IViaPoints {
  at: (t: number) => readonly number[];
  readonly curves: readonly AutoMovieEngineMotionKeyCurve.IPrepared[];
}
