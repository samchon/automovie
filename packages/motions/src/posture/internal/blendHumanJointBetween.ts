import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody } from "@automovie/interface";
import { prepareHumanJointBlendFrame } from "./prepareHumanJointBlendFrame";
import { blendHumanJointPair } from "./blendHumanJointPair";

/*
 * Blend one unchanged endpoint pair while body, canonical rig and tuple
 * values stay unchanged. The pair's numerical branch (a hinge's line, a ball
 * joint's arc or its range-bounded swing and twist) is prepared once here;
 * each share keeps original clipping, endpoints return the supplied tuples,
 * and every interior share returns a fresh reading.
 */
export function blendHumanJointBetween(
  body: Pick<IAutoMovieMotionHumanBody, "bones" | "skeleton">,
  bone: AutoMovieHumanoidBone,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
): (share: number) => readonly [number, number, number] {
  return blendHumanJointPair(prepareHumanJointBlendFrame(body, bone), from, to);
}
