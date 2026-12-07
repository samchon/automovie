import type { IAutoMovieVector3 } from "@automovie/interface";

import { type IWalkReachPelvis } from "../../locomotion/IWalkReachPelvis";
import type { IWalkLocomoteGroundContext } from "../IWalkLocomoteGroundContext";
import type { IWalkLocomoteSwingsSwing } from "../IWalkLocomoteSwingsSwing";
import { prepareWalkReachPelvis } from "../prepareWalkReachPelvis";
import type { IReachAt } from "./IReachAt";
import type { IReaching } from "./IReaching";

/**
 * The lowering a swinging leg asks of the pelvis at a ratio of its swing for
 * the ankle the schedule swings there, read from the schedule alone so that it
 * needs no settled pelvis and every instant settles the same.
 * Parameter context: What the settling reads of the walk's plan.
 * Parameter swing: The swing.
 * Returns: The lowering, metres.
 */
export function prepareReaching(
  context: IWalkLocomoteGroundContext,
  swing: IWalkLocomoteSwingsSwing,
  pelvis: ReturnType<typeof prepareWalkReachPelvis>,
): IReaching {
  const { side }: IWalkLocomoteSwingsSwing = swing;
  const scheduled: ReturnType<IWalkLocomoteGroundContext["scheduled"]> =
    context.scheduled(side, swing);
  return (
    u: number,
    current?: IReachAt,
    ankle?: IAutoMovieVector3,
  ): number => {
    const t: number = swing.off + u * (swing.on - swing.off);
    const frame: IWalkReachPelvis =
      current?.time === t
        ? current.pelvis
        : pelvis(context.root(t), context.steps.yaw(t), context.pelvis(t), {
            left: context.steps.foot("left", t),
            right: context.steps.foot("right", t),
          });
    return context.claim(
      frame.hips[side],
      ankle ?? scheduled(u).placement.ankle,
    );
  };
}
