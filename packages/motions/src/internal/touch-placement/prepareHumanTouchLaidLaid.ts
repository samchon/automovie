import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTouchArmReference } from "./prepareHumanTouchArmReference";
import { prepareHumanTouchLaidRest } from "./prepareHumanTouchLaidRest";

/**
 * The arm of a touch laid on its region, solved once on the entry posture
 * with the elbow's hint: the reference every second's fit of the touch is
 * held to (`ITouch.reference`), its forearm twist kept `MARGIN` degrees
 * inside the forearm's range.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter effector: The effector.
 * Parameter tangent: Which tangent.
 * Parameter along: What the effector's along axis lies on; the tangent when
 * absent.
 * Parameter elbow: Where the elbow lies, which `arm` lays the effector from;
 * natural when absent.
 * Returns: The solve of the reference from the entry posture, the region at the
 * entry, the elbow's hint (`bend`), world, what the effector faces, when the
 * lay needs it, with `reach`, the elbow's place, world, and, with `upright`,
 * how far the vessel leans toward the region, degrees (`lie`; upright when
 * absent).
 */
export function prepareHumanTouchLaidLaid(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  tangent: IAutoMovieMotionHumanTouchForm.Tangent,
  along: IAutoMovieMotionHumanTouch.ITouch["lay"] = "tangent",
  elbow?: IAutoMovieMotionHumanTouch.ITouch["elbow"],
): (
  posture: IAutoMovieMotionHumanPosture,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  hint: IAutoMovieVector3,
  facing?: IAutoMovieVector3,
  from?: IAutoMovieVector3,
  lean?: number,
) => NonNullable<IAutoMovieHumanLimbGoal["reference"]> {
  const reference: ReturnType<typeof prepareHumanTouchArmReference> =
    prepareHumanTouchArmReference(body, side);
  const rest: ReturnType<typeof prepareHumanTouchLaidRest> =
    prepareHumanTouchLaidRest(body, side, effector, tangent, along, elbow);
  return (
    posture: IAutoMovieMotionHumanPosture,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
    hint: IAutoMovieVector3,
    facing?: IAutoMovieVector3,
    from?: IAutoMovieVector3,
    lean?: number,
  ): NonNullable<IAutoMovieHumanLimbGoal["reference"]> =>
    reference(posture, rest(posture, place, hint, facing, from, lean));
}
