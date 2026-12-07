import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";

/** Store the wrist's exact straight segments as coefficients in action seconds. */
export function prepareToolTracePosition(
  keys: readonly IHumanLimbKey[],
): IAutoMovieMotionHumanPreparedCurve {
  const coefficients: number[] = [];
  for (let i: number = 1; i < keys.length; ++i) {
    const from: IHumanLimbKey = keys[i - 1]!;
    const to: IHumanLimbKey = keys[i]!;
    const a: IAutoMovieVector3 = from.goal.point;
    const b: IAutoMovieVector3 = to.goal.point;
    const seconds: number = to.time - from.time;
    coefficients.push(
      a.x,
      (b.x - a.x) / seconds,
      a.y,
      (b.y - a.y) / seconds,
      a.z,
      (b.z - a.z) / seconds,
    );
  }
  return {
    times: keys.map((key: IHumanLimbKey): number => key.time),
    width: 3,
    degree: 1,
    coefficients,
  };
}
