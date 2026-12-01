import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody } from "@automovie/interface";
import { prepareHumanJointBlendFrame } from "./prepareHumanJointBlendFrame";
import { blendHumanJointPair } from "./blendHumanJointPair";

/*
 * Blend one unchanged endpoint pair while body, canonical rig and tuple
 * values stay unchanged. The pair's numerical branch (a hinge's line, a ball
 * joint's arc or its range-bounded swing and twist) is prepared once a pair;
 * each ratio keeps original clipping, endpoints return the supplied tuples,
 * and every interior ratio returns a fresh reading.
 * Parameter body: The body, for the joint's axes and range.
 * Parameter bone: The joint.
 * Returns: The stage of an endpoint pair, giving the reader at a ratio.
 */
export function prepareBlendHumanJointBetween(
  body: Pick<IAutoMovieMotionHumanBody, "bones" | "skeleton">,
  bone: AutoMovieHumanoidBone,
): (
  from: readonly [number, number, number],
  to: readonly [number, number, number],
) => (ratio: number) => readonly [number, number, number] {
  const frame: ReturnType<typeof prepareHumanJointBlendFrame> =
    prepareHumanJointBlendFrame(body, bone);
  return (
    from: readonly [number, number, number],
    to: readonly [number, number, number],
  ): ((ratio: number) => readonly [number, number, number]) =>
    blendHumanJointPair(frame, from, to);
}
