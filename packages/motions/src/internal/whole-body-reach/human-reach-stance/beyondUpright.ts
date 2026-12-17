import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { STATURE as PICK_UP_ADJUST_STATURE } from "../../pickup/pick-up-adjust/STATURE";
import { STEP as PICK_UP_ADJUST_STEP } from "../../pickup/pick-up-adjust/STEP";
import { preparePickUpPostureShoulder } from "../../prop-handling/preparePickUpPostureShoulder";

/**
 * Whether a place lies lower than a standing entry reaches however it turns
 * and steps without lowering. Neither the turn nor the adjustment step
 * (`pickUpAdjust.turned`, `pickUpAdjustStepped`) inclines or lowers the
 * trunk: the step drops the hips only as far as the planted leg must reach
 * its foot, and the turn carries the shoulder about the trunk's axis. The
 * bound takes the most of both, the planted leg reaching its foot a whole
 * longest step away and the shoulder swung down by its whole distance from
 * the trunk's axis, and the arm and the hand at full length below that, so a
 * place it calls lower is beyond every such stance.
 * Parameter context: The action's context; its entry is the standing body.
 * Parameter side: The reaching arm.
 * Parameter place: The place the hand must reach, world metres.
 * Returns: Whether the place lies below the lowest the hand reaches.
 */
export function beyondUpright(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
  place: IAutoMovieVector3,
): boolean {
  const body: IAutoMovieMotionHumanBody = context.body;
  const shoulder: IAutoMovieVector3 = preparePickUpPostureShoulder(
    context,
    side,
  )(context.entry.posture);
  const axis: number = Math.abs(
    body.rest[
      side === "left"
        ? AutoMovieCoreBoneIndex.leftUpperArm
        : AutoMovieCoreBoneIndex.rightUpperArm
    ]!.x - body.rest[AutoMovieCoreBoneIndex.hips]!.x,
  );
  const leg: number = body.measure.hipHeight - body.measure.ankleHeight;
  const longest: number =
    (PICK_UP_ADJUST_STEP * body.measure.stature) / PICK_UP_ADJUST_STATURE;
  const drop: number =
    leg - Math.sqrt(Math.max(0, leg * leg - longest * longest));
  return (
    shoulder.y - place.y >
    body.measure.upperArm +
      body.measure.forearm +
      body.measure.hand +
      drop +
      axis
  );
}
