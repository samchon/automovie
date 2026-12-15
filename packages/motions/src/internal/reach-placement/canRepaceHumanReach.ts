import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { HUMAN_ARM_PREPARATION_ABORT } from "../arm-pose-planning/HUMAN_ARM_PREPARATION_ABORT";
import type { IHumanArmPreparationAbort } from "../arm-pose-planning/IHumanArmPreparationAbort";

/** Settlement borrows earlier arm solutions but cannot move a placed cue. */
export function canRepaceHumanReach(
  handover?: IAutoMovieMotionHumanActionContext.IHandover & IHumanArmPreparationAbort,
): boolean {
  return handover?.[HUMAN_ARM_PREPARATION_ABORT] !== undefined;
}
