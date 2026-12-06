import { AutoMovieEngineMotionKeyCurve as Curve } from "@automovie/engine";

export interface IVectorKeyTrack {
  readonly type: "vector";
  readonly keys: readonly Curve.IVectorKey[];
}
