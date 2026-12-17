import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { HUMAN_HOLD_FAILURES } from "../human-refusal-diagnostics/HUMAN_HOLD_FAILURES";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** Bind a held prop to the hand carrying it in the displayed entry pose. */
export function readHeldFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  by?: AutoMovieHumanSide,
): IAutoMovieResult<IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetLink>, IAutoMovieMotionError, null> {
  const side: AutoMovieHumanSide | undefined =
    by ??
    (context.entry.holds.left === prop
      ? "left"
      : context.entry.holds.right === prop
        ? "right"
        : undefined);
  if (side === undefined || context.entry.holds[side] !== prop) {
    const refused = refuseHumanMotion(
      {
        kind: "affordance",
        axis: "target.prop",
        value: prop,
        performer: context.subject,
        reason: `no hand holds ${prop} as the action begins`,
        fix: "take hold of the prop in an earlier action, or name its root",
      },
      context.entry.time,
    );
    if (side === undefined || context.entry.holds[side] === undefined)
      HUMAN_HOLD_FAILURES.set(refused.errors[0]!, { role: "require", prop, side });
    return refused;
  }
  const link: IAutoMovieMotionFrameTargetLink & {
    link: AutoMovieHumanoidBone;
  } = {
    type: "link",
    link: side === "left" ? "leftHand" : "rightHand",
  };
  const bound: ReturnType<typeof readHumanPropBinding> =
    readHumanPropBinding(context, prop, context.entry.time - context.offset);
  if (!bound.success) return bound;
  // Bind the actual displayed entry, before a new part fits the working arm.
  const bone: IAutoMovieResolvedBone =
    preparePoseBones(context.body, [link.link])(
      context.entry.pose,
    )[AutoMovieCoreBoneIndex[link.link]]!;
  const hand: IAutoMovieRigidTransform = {
    position: bone.worldPosition,
    rotation: bone.worldRotation,
  };
  const item: ReturnType<typeof readHumanValidation<IAutoMovieRigidTransform>> =
    readHumanValidation(
      context,
      (): IAutoMovieRigidTransform => {
        return bound.value.frame(context.entry.time);
      },
      context.entry.time - context.offset,
    );
  if (!item.success) return item;
  return {
    success: true,
    value: {
      type: "offset",
      of: link,
      transform: AutoMovieCoreRigidTransform.prepareRelative(hand)(item.value),
    },
  };
}
