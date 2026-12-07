import { AutoMovieEngineMotionKeyCurve as Curve } from "@automovie/engine";

export interface IRotationKeyTrack {
  readonly type: "rotation";
  readonly keys: readonly Curve.IRotationKey[];
}
