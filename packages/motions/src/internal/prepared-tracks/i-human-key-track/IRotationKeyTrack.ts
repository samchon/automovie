import { AutoMovieCoreMotionKeyCurve as Curve } from "@automovie/core";

export interface IRotationKeyTrack {
  readonly type: "rotation";
  readonly keys: readonly Curve.IRotationKey[];
}
