import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";

/** Bind a held prop to the hand carrying it in the displayed entry pose. */
export function readHeldFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  by?: AutoMovieHumanSide,
): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetLink> {
  const side: AutoMovieHumanSide | undefined =
    by ??
    (context.entry.holds.left === prop
      ? "left"
      : context.entry.holds.right === prop
        ? "right"
        : undefined);
  if (side === undefined || context.entry.holds[side] !== prop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "target.prop",
      value: prop,
      reason: `no hand holds ${prop} as the action begins`,
      fix: "take hold of the prop in an earlier action, or name its root",
    });
  const link: IAutoMovieMotionFrameTargetLink & {
    link: AutoMovieHumanoidBone;
  } = {
    type: "link",
    link: side === "left" ? "leftHand" : "rightHand",
  };
  // Bind the actual displayed entry, before a new part fits the working arm.
  const bone: IAutoMovieResolvedBone =
    preparePoseBones(context.body, [link.link])(
      context.entry.pose,
    )[AutoMovieEngineBoneIndex[link.link]]!;
  const hand: IAutoMovieRigidTransform = {
    position: bone.worldPosition,
    rotation: bone.worldRotation,
  };
  const item: IAutoMovieRigidTransform = context
    .prop(prop)
    .frame(context.entry.time);
  return {
    type: "offset",
    of: link,
    transform: AutoMovieEngineRigidTransform.prepareRelative(hand)(item),
  };
}
