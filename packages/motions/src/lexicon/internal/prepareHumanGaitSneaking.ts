import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

import { walkWalking } from "../../compose/locomotion/walkWalking";
import { HumanGait } from "./HumanGait";

/*
 * The sneak's slow short steps with the arms held close (`HumanGait.SNEAK`),
 * with what the variant adds: its pelvis drop or its raised heels.
 */
export function prepareHumanGaitSneaking(
  variant: Partial<IAutoMovieMotionHumanWalkGait>,
): IAutoMovieMotionHumanWalkGait {
  const walking: IAutoMovieMotionHumanWalkGait = walkWalking(
    HumanGait.SNEAK.froude,
  );
  return {
    ...walking,
    step: (froude: number): number =>
      HumanGait.SNEAK.step * walking.step(froude),
    arms: HumanGait.SNEAK.arms,
    ...variant,
  };
}
