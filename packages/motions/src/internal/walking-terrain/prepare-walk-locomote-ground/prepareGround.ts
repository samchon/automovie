import type { IWalkLocomoteGroundContext } from "../IWalkLocomoteGroundContext";
import type { IWalkLocomoteSwingPlaces } from "../../locomotion/IWalkLocomoteSwingPlaces";
import { type IWalkReachGround } from "../IWalkReachGround";
import { type IWalkReachPelvis } from "../../locomotion/IWalkReachPelvis";
import { WALK_LEG_ROCKER } from "../../locomotion/WALK_LEG_ROCKER";
import { prepareWalkReachGround } from "../prepareWalkReachGround";
import { prepareWalkReachPelvis } from "../prepareWalkReachPelvis";
import type { IReachAt } from "./IReachAt";
import type { IClaim } from "./IClaim";
import type { IGround } from "./IGround";
import type { IClaimOf } from "./IClaimOf";
import { prepareClaimOf } from "./prepareClaimOf";

/**
 * Prepare the settling of the pelvis at a second from the prepared swing claims.
 * Parameter context: What the settling reads of the walk's plan.
 * Parameter places: Each footfall's position among the ordered swings.
 * Parameter claims: The completed swing claims in toe-off order.
 * Returns: The settled pelvis and feet at a second.
 */
export function prepareGround(
  context: IWalkLocomoteGroundContext,
  places: IWalkLocomoteSwingPlaces,
  pelvis: ReturnType<typeof prepareWalkReachPelvis>,
  settle: ReturnType<typeof prepareWalkReachGround>,
  claims: readonly IClaim[],
): IGround {
  const left: IClaimOf = prepareClaimOf(context, places.left, "left");
  const right: IClaimOf = prepareClaimOf(context, places.right, "right");
  return (t, feet, amount, hips, root): IWalkReachGround => {
    const frame: IWalkReachPelvis = pelvis(
      root,
      context.steps.yaw(t),
      hips,
      feet,
    );
    const current: IReachAt = { time: t, pelvis: frame };
    const ofLeft: number | undefined = left(claims, feet.left, current);
    const ofRight: number | undefined = right(claims, feet.right, current);
    return settle(
      root,
      frame,
      feet,
      {
        ...(ofLeft === undefined ? {} : { left: ofLeft }),
        ...(ofRight === undefined ? {} : { right: ofRight }),
      },
      // The forefoot rocker is a stepping foot's: it comes in with the gait and goes with it, so a walk stands flat where it starts and stops.
      WALK_LEG_ROCKER * amount,
      undefined,
      {},
      undefined,
      {},
      // The claims' rounding comes in with the gait too, so a walk opens on
      // the root of the stance it starts in.
      amount,
    );
  };
}
