import type { IFixedHumanHandover } from "../action-preparation/IFixedHumanHandover";
import { HUMAN_ARM_PREPARATION_ABORT } from "../arm-pose-planning/HUMAN_ARM_PREPARATION_ABORT";
import type { IHumanArmPreparationAbort } from "../arm-pose-planning/IHumanArmPreparationAbort";

/** Settlement borrows earlier arm solutions but cannot move a placed cue. */
export function canRepaceHumanReach(
  handover?: IFixedHumanHandover & IHumanArmPreparationAbort,
): boolean {
  // A path selected by the opportunity to move its clock must be
  // reconsidered once that clock is fixed, even after a geometric refusal.
  if (handover?.[HUMAN_ARM_PREPARATION_ABORT] === undefined) return false;
  handover.paceRead = true;
  return true;
}
