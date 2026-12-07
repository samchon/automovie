import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareWalkReachSwingPrepareFlexion } from "../../locomotion/prepareWalkReachSwingPrepareFlexion";
import type { IWalkLocomoteSolveContext } from "../IWalkLocomoteSolveContext";
import type { IWalkLocomoteSwingsSwing } from "../IWalkLocomoteSwingsSwing";
import { WALK_LOCOMOTE_LOWERING_TOLERANCE } from "../WALK_LOCOMOTE_LOWERING_TOLERANCE";
import type { ISwing } from "./ISwing";

/**
 * A backward walking swing's thigh flexes no further than at its toe-off
 * (`prepareWalkReachSwing`): a swing whose travel turns more than 120
 * degrees from the pelvis's facing steps backward, the footprints' own
 * rule (`walkStepsFootprints`), and its bound is its thigh's flexion over
 * the foot it leaves, settled at the toe-off; a foot that stays within the
 * limb solver's place tolerance steps in place.
 */
export function prepareFlexion({
  body,
  gait,
  steps,
  pelvis,
  ground,
}: IWalkLocomoteSolveContext): (
  swing: IWalkLocomoteSwingsSwing,
  read: ISwing["read"],
) => number | undefined {
  if (gait.swing > 1) return (): undefined => undefined;
  const left: ReturnType<typeof prepareWalkReachSwingPrepareFlexion> =
    prepareWalkReachSwingPrepareFlexion(body, "left");
  const right: ReturnType<typeof prepareWalkReachSwingPrepareFlexion> =
    prepareWalkReachSwingPrepareFlexion(body, "right");
  return (
    swing: IWalkLocomoteSwingsSwing,
    read: ISwing["read"],
  ): number | undefined => {
    const from: IAutoMovieVector3 = read(0).placement.ankle;
    const to: IAutoMovieVector3 = read(1).placement.ankle;
    const travel: number = Math.hypot(to.x - from.x, to.z - from.z);
    if (travel <= WALK_LOCOMOTE_LOWERING_TOLERANCE) return undefined;
    const middle: number = (swing.off + swing.on) / 2;
    const yaw: number =
      (ground.settle(middle, {
        left: steps.foot("left", middle),
        right: steps.foot("right", middle),
      }).yaw *
        Math.PI) /
      180;
    if (
      (to.x - from.x) * Math.sin(yaw) + (to.z - from.z) * Math.cos(yaw) >=
      -0.5 * travel
    )
      return undefined;
    // The pelvis at the toe-off as every second's solve settles it.
    const amount: number = steps.amount(swing.off);
    return (swing.side === "left" ? left : right)(
      ground.settle(
        swing.off,
        {
          left: steps.foot("left", swing.off),
          right: steps.foot("right", swing.off),
        },
        amount,
        pelvis(swing.off, steps.phase(swing.off), amount),
      ),
      from,
    );
  };
}
