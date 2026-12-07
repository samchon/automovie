import { AutoMovieEngineMotionKeyCurve as Curve } from "@automovie/engine";

export interface IScalarKeyTrack {
  readonly type: "scalar";
  readonly keys: readonly Curve.IKey[];
  readonly angle?: boolean;
}
