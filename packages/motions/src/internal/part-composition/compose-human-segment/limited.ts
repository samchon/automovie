import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../../../primitives/human/body/AutoMovieMotionHumanBody";
import type { ILimited } from "./ILimited";
import { both } from "./both";

/**
 * The bodies an action is fitted on, by the action second each starts at: its
 * own, and while joint limits cover a second the body whose rig carries those
 * ranges, so every fit and the clamp honour them while they fit. Limits that
 * overlap intersect.
 */
export function limited(
  body: IAutoMovieMotionHumanBody,
  { limits, end }: Pick<IAutoMovieMotionHumanPrepared, "limits" | "end">,
): readonly ILimited[] {
  return [
    0,
    ...limits.flatMap(
      (limit: IAutoMovieMotionHumanAuthoring.ILimit): number[] => [
        limit.start,
        // A limit that runs to the action's end holds there.
        limit.end >= end ? Infinity : limit.end,
      ],
    ),
  ]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, i: number, all: readonly number[]): boolean =>
        time !== Infinity && (i === 0 || time !== all[i - 1]),
    )
    .map((time: number): ILimited => {
      const joints: Partial<
        Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>
      > = {};
      for (const limit of limits) {
        if (time < limit.start || (limit.end <= time && limit.end < end))
          continue;
        for (const [bone, joint] of Object.entries(limit.joints) as [
          AutoMovieHumanoidBone,
          IAutoMovieMotionHumanLimits.IJoint,
        ][]) {
          const was: IAutoMovieMotionHumanLimits.IJoint | undefined =
            joints[bone];
          joints[bone] =
            was === undefined
              ? joint
              : {
                  flexion: both(was.flexion, joint.flexion),
                  abduction: both(was.abduction, joint.abduction),
                  twist: both(was.twist, joint.twist),
                };
        }
      }
      return { time, body: AutoMovieMotionHumanBody.narrow(body, joints) };
    });
}
