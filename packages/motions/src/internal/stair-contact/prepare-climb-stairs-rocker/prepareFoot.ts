import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import type { IHumanFootHeadingPitch } from "../../foot-support/IHumanFootHeadingPitch";
import { humanFootHeadingPitch } from "../../foot-support/humanFootHeadingPitch";
import { prepareHumanFootPivot } from "../../foot-support/prepareHumanFootPivot";
import { WALK_LEG_ROCKER } from "../../locomotion/WALK_LEG_ROCKER";
import { prepareWalkLegHeelRise } from "../../locomotion/prepareWalkLegHeelRise";
import type { IClimbStairsPrintsEntry } from "../IClimbStairsPrintsEntry";
import type { IClimbStairsRockerFoot } from "../IClimbStairsRockerFoot";
import type { IClimbStairsRockerRocked } from "../IClimbStairsRockerRocked";
import type { ReadClimbStairsRocker } from "../ReadClimbStairsRocker";

/**
 * One foot's rockers.
 */
export function prepareFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  prints: readonly IClimbStairsPrintsEntry[],
): IClimbStairsRockerFoot {
  const ballOf: (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ) => IAutoMovieVector3 = prepareHumanFootPoint(body, side, "mtp")();
  const riseOf: ReturnType<typeof prepareWalkLegHeelRise> =
    prepareWalkLegHeelRise(body, side);
  const pivotOf: ReturnType<typeof prepareHumanFootPivot> =
    prepareHumanFootPivot(body, side, "mtp");
  /**
   * The rigid forefoot and rocker geometry of one placement.
   */
  function prepareAt(
    placement: IAutoMovieMotionHumanFoot.IPlacement,
  ): ReadClimbStairsRocker {
    const { heading, pitch }: IHumanFootHeadingPitch = humanFootHeadingPitch(
      placement.rotation,
    );
    const ball: IAutoMovieVector3 = ballOf(placement);
    const rise: ReturnType<typeof riseOf> = riseOf(
      ball,
      heading,
      WALK_LEG_ROCKER,
    );
    const turned: ReturnType<typeof pivotOf> = pivotOf(ball, heading);
    return (
      hip: IAutoMovieVector3,
      dorsal: number,
    ): IClimbStairsRockerRocked => {
      const reached: number = rise(hip, pitch, dorsal);
      if (reached === pitch) return { placement, flexion: 0 };
      return { placement: turned(reached), flexion: pitch - reached };
    };
  }
  return {
    prints: prints.map(
      ({ print }: IClimbStairsPrintsEntry): ReadClimbStairsRocker =>
        prepareAt(print.placement),
    ),
    swinging: prepareAt,
  };
}
