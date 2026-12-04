import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import type { IWalkFootEnd } from "../../compose/locomotion/IWalkFootEnd";

/*
 * A foot as its schedule alone has it, before any pelvis is settled.
 * Parameter foot: The scheduled foot.
 * Returns: Its ankle, rotation and toes.
 */
export function walkLocomoteGroundScheduled(
  foot: IAutoMovieMotionHumanWalkFoot.IScheduled,
): IWalkFootEnd {
  return {
    ankle: foot.placement.ankle,
    rotation: foot.placement.rotation,
    toes: foot.toes,
  };
}
