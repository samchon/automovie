import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
} from "@automovie/interface";

import { prepareStrikingHandStrain } from "../striking-blade/prepareStrikingHandStrain";
import { prepareStrikingRollShoulder } from "./prepareStrikingRollShoulder";

/**
 * Rank the straight-wrist elbow's distance residual from the shoulder in
 * metres before fitting candidates.
 */
export function prepareStrikingRollStrain(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
): (
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  posture: IAutoMovieMotionHumanPosture,
) => number {
  const shoulder: ReturnType<typeof prepareStrikingRollShoulder> = prepareStrikingRollShoulder(
    context,
    tool.side,
  );
  const strain: ReturnType<typeof prepareStrikingHandStrain> = prepareStrikingHandStrain(
    context.body,
    tool.side,
  );
  return (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    posture: IAutoMovieMotionHumanPosture,
  ): number => strain(frame, shoulder(posture));
}
