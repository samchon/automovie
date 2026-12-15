import { AutoMovieCoreMotionKeyCurve as Curve } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanKeyReader } from "./IHumanKeyReader";
import type { IHumanKeyTrack } from "./IHumanKeyTrack";
import { admitHumanKeyCurve } from "./admitHumanKeyCurve";

/** Bind the authored track's value lanes before encoding display coefficients. */
export function prepareHumanKeyReader(
  channel: IHumanKeyTrack,
  context?: Pick<IAutoMovieMotionHumanActionContext, "subject" | "offset">,
): IAutoMovieResult<IHumanKeyReader, IAutoMovieMotionError, null> {
  if (channel.type === "scalar") {
    const scalar: ReturnType<typeof admitHumanKeyCurve<Curve.IPrepared>> = admitHumanKeyCurve(
      Curve.prepare(channel.keys, {
        angle: channel.angle === true,
        peak: false,
      }),
      context,
    );
    if (!scalar.success) return scalar;
    return {
      ...scalar,
      value: {
        at: (t: number): readonly number[] => [scalar.value.at(t)],
        rate: (t: number, incoming: boolean): readonly number[] => [
          incoming ? scalar.value.rateBefore(t) : scalar.value.rate(t),
        ],
      },
    };
  }
  if (channel.type === "vector") {
    const vector: ReturnType<typeof admitHumanKeyCurve<Curve.IPreparedVector>> = admitHumanKeyCurve(
      Curve.prepareVector(channel.keys, { peak: false }),
      context,
    );
    if (!vector.success) return vector;
    function lanes(v: IAutoMovieVector3): readonly number[] {
      return [v.x, v.y, v.z];
    }
    return {
      ...vector,
      value: {
        at: (t: number): readonly number[] => lanes(vector.value.at(t)),
        rate: (t: number, incoming: boolean): readonly number[] =>
          lanes(incoming ? vector.value.rateBefore(t) : vector.value.rate(t)),
      },
    };
  }
  const rotation: ReturnType<typeof admitHumanKeyCurve<Curve.IPreparedRotation>> = admitHumanKeyCurve(
    Curve.prepareRotation(channel.keys),
    context,
  );
  if (!rotation.success) return rotation;
  return {
    ...rotation,
    value: {
      at: (t: number): readonly number[] => {
        const q: IAutoMovieQuaternion = rotation.value.at(t);
        return [q.x, q.y, q.z, q.w];
      },
    },
  };
}
