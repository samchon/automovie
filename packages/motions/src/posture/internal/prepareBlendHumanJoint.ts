import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody } from "@automovie/interface";
import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";
import { prepareHumanJointBlendFrame } from "./prepareHumanJointBlendFrame";
import { blendHumanJointPair } from "./blendHumanJointPair";

/*
 * Prepare the selected joints' blend frames. A name without one is blended in
 * a frame read for that blend. The body, axes and ranges stay unchanged for
 * the reader. Each share borrows its input tuples and returns a fresh interior
 * reading.
 * Parameter body: The unchanged body for this operation.
 * Parameter needed: The joints bound before sampling, when known.
 * Returns: A joint blender whose clipped endpoints return the supplied
 * tuples.
 */
export function prepareBlendHumanJoint(
  body: Pick<IAutoMovieMotionHumanBody, "bones" | "skeleton">,
  needed: ReadonlySet<AutoMovieHumanoidBone> = new Set(),
): (
  bone: AutoMovieHumanoidBone,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  share: number,
) => readonly [number, number, number] {
  const frames: ReadonlyMap<
    AutoMovieHumanoidBone,
    IHumanJointBlendFrame | null
  > = new Map(
    [...needed].map(
      (
        bone: AutoMovieHumanoidBone,
      ): [AutoMovieHumanoidBone, IHumanJointBlendFrame | null] => [
        bone,
        prepareHumanJointBlendFrame(body, bone),
      ],
    ),
  );
  return (
    bone: AutoMovieHumanoidBone,
    from: readonly [number, number, number],
    to: readonly [number, number, number],
    share: number,
  ): readonly [number, number, number] => {
    const frame: IHumanJointBlendFrame | null | undefined = frames.get(bone);
    return blendHumanJointPair(
      frame === undefined ? prepareHumanJointBlendFrame(body, bone) : frame,
      from,
      to,
    )(share);
  };
}
