import { AutoMovieCoreMotionKeyCurve as Curve } from "@automovie/core";

export interface IVectorKeyTrack {
  readonly type: "vector";
  readonly keys: readonly Curve.IVectorKey[];
}
