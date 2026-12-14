import { AutoMovieCoreMotionKeyCurve as Curve } from "@automovie/core";

export interface IScalarKeyTrack {
  readonly type: "scalar";
  readonly keys: readonly Curve.IKey[];
  readonly angle?: boolean;
}
