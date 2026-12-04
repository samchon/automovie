import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { HumanArmSwingAngles } from "../../internal/arm-trajectory/swing/HumanArmSwingAngles";
import type { HumanArmSwingEntered } from "../../internal/arm-trajectory/swing/HumanArmSwingEntered";
import { prepareHumanArmSwingEntry } from "../../internal/arm-trajectory/swing/prepareHumanArmSwingEntry";

/*
 * A posture whose arms, written by joint angles with no hand goal (a gait's
 * swing), are kept clear of the body: a swinging arm passing the thigh is let
 * out at the shoulder, so each named arm takes the least added abduction, up to
 * `SPAN`, at which each reading of its room is within that reading in the quiet
 * stance, found by bisection to the body's precision (`precision`); an arm that
 * swings no deeper than it hangs is left as written.
 * Parameter body: The body.
 * Parameter sides: The arms to keep clear.
 * Parameter entered: Each arm's room as it entered the action, where it entered
 * lying deeper than in the quiet stance (a hand left on a thigh by the action
 * before); the stance's alone when absent.
 * Returns: The reader of the posture with the arms' upper arm joints let out, at
 * the posture, the arms' joints set and their goals absent, the cold resolve of
 * this very posture, when its caller already holds it (`resolveHumanPosture` or
 * `fit` of its assembly), the posture resolved there when absent, and an
 * abduction bracket of the current time.
 */
export function prepareHumanArmSwing(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  entered?: HumanArmSwingEntered,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolved?: IAutoMoviePose,
  hinted?: HumanArmSwingAngles,
) => IAutoMovieMotionHumanPosture {
  return prepareHumanArmSwingEntry(body, sides).bind(entered);
}
