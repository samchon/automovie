import { AutoMovieEngineMotionKeyCurve as Curve } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanKeyTrack } from "./IHumanKeyTrack";
import { requireHumanKeyCurve } from "../../compose/prepared/requireHumanKeyCurve";

/** Bind the authored track's value lanes before encoding display coefficients. */
export function prepareHumanKeyReader(
  channel: IHumanKeyTrack,
): (t: number) => readonly number[] {
  if (channel.type === "scalar") {
    const scalar: Curve.IPrepared = requireHumanKeyCurve(
      Curve.prepare(channel.keys, {
        angle: channel.angle === true,
        peak: false,
      }),
    );
    return (t: number): readonly number[] => [scalar.at(t)];
  }
  if (channel.type === "vector") {
    const vector: Curve.IPreparedVector = requireHumanKeyCurve(
      Curve.prepareVector(channel.keys, { peak: false }),
    );
    return (t: number): readonly number[] => {
      const v: IAutoMovieVector3 = vector.at(t);
      return [v.x, v.y, v.z];
    };
  }
  const rotation: Curve.IPreparedRotation = requireHumanKeyCurve(
    Curve.prepareRotation(channel.keys),
  );
  return (t: number): readonly number[] => {
    const q: IAutoMovieQuaternion = rotation.at(t);
    return [q.x, q.y, q.z, q.w];
  };
}
