import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesPaced,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { admitPhaseDuration } from "./admitPhaseDuration";

/** The seconds a declared amount takes at its declared pace. */
export function readPacedPhaseLength(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: IAutoMovieMotionHumanPhasesPaced,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const { amount, seconds }: IAutoMovieMotionHumanPhasesPaced.IPace =
    length.pace;
  if (!(amount > 0 && Number.isFinite(amount) && seconds > 0 && Number.isFinite(seconds)))
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${axis}.pace`,
      value: [amount, seconds],
      reason: "a pace covers a positive amount in positive seconds",
      fix: "give the measured amount and the seconds it took",
    }, context.offset);
  return admitPhaseDuration(axis, (length.amount / amount) * seconds);
}
