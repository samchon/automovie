import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";
import { prepareHumanJointBlendFrame } from "./prepareHumanJointBlendFrame";
import { blendHumanJointPair } from "./blendHumanJointPair";

/*
 * Prepare a joint's blend frame, then the pair of angles it is blended between.
 * The body, axes and ranges stay unchanged for the reader. Each ratio borrows
 * its input tuples and returns a fresh interior reading.
 * Parameter body: The unchanged body for this operation.
 * Returns: The stage of the joint, whose stage of two angles is a blender whose
 * clipped endpoints return the supplied tuples.
 */
export function prepareBlendHumanJoint(
  body: Pick<IAutoMovieMotionHumanBody, "bones" | "skeleton">,
): (
  bone: AutoMovieHumanoidBone,
) => (
  from: readonly [number, number, number],
  to: readonly [number, number, number],
) => (ratio: number) => readonly [number, number, number] {
  return (bone: AutoMovieHumanoidBone) => {
    const frame: IHumanJointBlendFrame | null = prepareHumanJointBlendFrame(
      body,
      bone,
    );
    return (
      from: readonly [number, number, number],
      to: readonly [number, number, number],
    ) => blendHumanJointPair(frame, from, to);
  };
}
