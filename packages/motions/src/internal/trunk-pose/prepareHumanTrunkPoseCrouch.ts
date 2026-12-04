import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HumanPhysics } from "../../law/internal/HumanPhysics";
import type { IHumanTrunkPoseCrouchFit } from "./IHumanTrunkPoseCrouchFit";
import type { IHumanTrunkPoseShape } from "./IHumanTrunkPoseShape";
import { prepareHumanBalanceShift } from "../balance-reading/prepareHumanBalanceShift";
import { prepareHumanTrunkPoseCrouchBack } from "./prepareHumanTrunkPoseCrouchBack";
import { prepareHumanTrunkPoseFooting } from "../../compose/internal/prepareHumanTrunkPoseFooting";

/*
 * Prepare one crouch's planted feet and full-depth balance shift so repeated
 * clock windows can apply the same geometry with their own share. The body,
 * standing posture and dimensional inputs remain unchanged for the returned
 * reader's lifetime; a different stance or depth prepares anew.
 * Parameter props: The body, fixed stance, hip displacement, inclination and
 * planted legs.
 * Returns: A posture writer at the supplied share in [0, 1], without a clock
 * or sampled pose cache.
 * When depth or pitch is negative or non-numeric.
 */
export function prepareHumanTrunkPoseCrouch(
  props: IHumanTrunkPoseShape,
  window?: IAutoMovieMotionHumanBalance.Window,
): IHumanTrunkPoseCrouchFit {
  if (window === undefined)
    HumanPhysics.fixed(
      props,
      "a geometric crouch share has no event clock for a timed balance correction",
    );
  if (props.depth < 0 || props.pitch < 0)
    throw new Error("A crouch's depth and pitch are not negative");
  const fit: IHumanTrunkPoseCrouchFit = {
    body: props.body,
    feet: prepareHumanTrunkPoseFooting(props.body)(props.standing),
    legs: props.legs ?? ["left", "right"],
    depth: props.depth,
    pitch: props.pitch,
    displacement: props.back ?? 0,
    back: 0,
  };
  if (window === undefined || window === null) return fit;
  // Optional balance adds one prepared correction to the geometric path.
  const lowered: ReturnType<typeof prepareHumanTrunkPoseCrouchBack> =
    prepareHumanTrunkPoseCrouchBack(fit);
  return {
    ...fit,
    back: prepareHumanBalanceShift(props.body)(
      (back: number): IAutoMovieMotionHumanPosture =>
        lowered(props.standing, 1, back),
    ),
  };
}
