import { AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunkTarget,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import type { IAuthoredHumanTrunkDirection } from "./IAuthoredHumanTrunkDirection";
import { prepareHumanTrunkTargetDirection } from "./prepareHumanTrunkTargetDirection";

/**
 * A direction over a window: the facing at its opening turned by a heading, or
 * the way from the hips to a target's origin, read once at the opening unless
 * the target is tracked live.
 */
export function prepareAuthoredHumanTrunkDirection(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionHumanTrunkTarget | undefined,
  opening: IAutoMovieMotionHumanPosture,
  start: number,
  heading: number = 0,
  axis: string = "by",
): IAutoMovieResult<IAuthoredHumanTrunkDirection, IAutoMovieMotionError, null> {
  if (target === undefined) {
    const facing: number = opening.yaw + heading;
    return {
      success: true,
      value: {
        live: false,
        azimuth: (
          posture: IAutoMovieMotionHumanPosture,
        ): ReturnType<IAuthoredHumanTrunkDirection["azimuth"]> =>
          ({ success: true, value: facing - posture.yaw }),
      },
    };
  }
  let most: number | undefined;
  if (target.most !== undefined) {
    const admitted: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange(`${axis}.most`, target.most, {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "deg",
        open: "minimum",
      });
    if (!admitted.success) return admitted;
    most = admitted.value;
  }
  const wayTo: ReturnType<typeof prepareHumanTrunkTargetDirection> =
    prepareHumanTrunkTargetDirection(context, target);
  const first: ReturnType<typeof wayTo> = wayTo(opening, start);
  if (!first.success) return first;
  const live: boolean = target.track === "live";
  const value: IAuthoredHumanTrunkDirection = {
    live,
    azimuth(
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): ReturnType<IAuthoredHumanTrunkDirection["azimuth"]> {
      const way: ReturnType<typeof wayTo> = live && (t !== start || posture !== opening)
        ? wayTo(posture, t)
        : { success: true, value: first.value };
      if (!way.success) return way;
      const local: IAutoMovieVector3 = prepareHumanFrameLocal({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })(way.value);
      const azimuth: number = (Math.atan2(local.x, local.z) * 180) / Math.PI;
      // `IAutoMovieMotionHumanTrunkTarget.most` bounds the turn toward the
      // target to +/- `most` degrees; without it the joints' own ranges alone
      // limit the turn.
      return {
        ...way,
        value: most === undefined
          ? azimuth
          : AutoMovieCoreMath.clamp(azimuth, -most, most),
      };
    },
  };
  return { ...first, value };
}
