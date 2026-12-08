import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { ZERO_TUPLE } from "../reference-frames/ZERO_TUPLE";
import type { IHumanShapeBlendKey } from "./IHumanShapeBlendKey";
import { blendHumanShapeDeltas as blend } from "./blendHumanShapeDeltas";
import { humanShapeBlendBones as bonesOf } from "./humanShapeBlendBones";

/**
 * Prepare the linear blend of two clinical joint maps (two hand shapes, or two
 * postures' or exercise keys' joints): every bone either map names, a bone a
 * map leaves out read as zero, each axis at `from + (to - from) * weight`. It
 * is the one owner of a linear joint-space blend; a joint blended as a rotation
 * is `blendHumanJoint`'s.
 * @param from The first shape, clinical degrees by bone; read now.
 * @param to The second shape in the same axes; read now.
 * @returns The blend at a unitless weight, fresh tuples, without clipping or a
 * time profile.
 */
export function prepareHumanShapeBlend(
  from: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
  to: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
): (weight: number) => IAutoMovieMotionHumanPosture["joints"] {
  const keys: IHumanShapeBlendKey[] = bonesOf(from, to).map(
    (bone): IHumanShapeBlendKey => {
      const a: readonly [number, number, number] = from[bone] ?? ZERO_TUPLE;
      const b: readonly [number, number, number] = to[bone] ?? ZERO_TUPLE;
      return {
        bone,
        origin: [a[0], a[1], a[2]],
        difference: [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      };
    },
  );
  return (weight: number): IAutoMovieMotionHumanPosture["joints"] => {
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, origin, difference } of keys)
      out[bone] = blend(
        origin,
        difference[0],
        difference[1],
        difference[2],
        weight,
      );
    return out;
  };
}
