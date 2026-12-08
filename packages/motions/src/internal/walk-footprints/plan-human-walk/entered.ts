import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import type { IHumanWalkPrint } from "../IHumanWalkPrint";

/**
 * The stance a foot enters in.
 */
export function entered(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  ground: boolean,
): IHumanWalkPrint {
  const foot: IAutoMovieMotionHumanEntryState.IFoot =
    side === "left" ? context.entry.feet.left : context.entry.feet.right;
  return {
    side,
    ankle: foot.ankle,
    yaw: humanPostureHeadingAngles(foot.rotation).yaw,
    ...(ground ? { rotation: foot.rotation } : {}),
  };
}
