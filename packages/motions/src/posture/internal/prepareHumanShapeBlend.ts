import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { HUMAN_SHAPE_BLEND_ZERO as ZERO } from "../../internal/pose-shape-blend/HUMAN_SHAPE_BLEND_ZERO";
import type {
  IHumanShapeBlendOrigin as IOrigin,
} from "../../internal/pose-shape-blend/IHumanShapeBlendOrigin";
import { blendHumanShapeDeltas as blend } from "../../internal/pose-shape-blend/blendHumanShapeDeltas";
import { humanShapeBlendBones as bonesOf } from "../../internal/pose-shape-blend/humanShapeBlendBones";

/*
 * Prepare the linear blend of two clinical joint maps (two hand shapes, or two
 * postures' or exercise keys' joints): every bone either map names, a bone a
 * map leaves out read as zero, each axis at `from + (to - from) * weight`. It
 * is the one owner of a linear joint-space blend; a joint blended as a rotation
 * is `blendHumanJoint`'s.
 * Parameter from: The first shape, clinical degrees by bone; read now.
 * Parameter to: The second shape in the same axes; read now.
 * Returns: The blend at a unitless weight, fresh tuples, without clipping or a
 * time profile.
 */
export function prepareHumanShapeBlend(
  from: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
  to: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
): (weight: number) => IAutoMovieMotionHumanPosture["joints"] {
  const keys: IKey[] = bonesOf(from, to).map((bone): IKey => {
    const a: readonly [number, number, number] = from[bone] ?? ZERO;
    const b: readonly [number, number, number] = to[bone] ?? ZERO;
    return {
      bone,
      origin: [a[0], a[1], a[2]],
      difference: difference(a, b),
    };
  });
  return (weight: number): IAutoMovieMotionHumanPosture["joints"] => {
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, origin, difference } of keys)
      out[bone] = blend(origin, difference[0], difference[1], difference[2], weight);
    return out;
  };
}

function difference(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): readonly [number, number, number] {
  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
}

/*
 * One bone's fixed blend operands, clinical degrees.
 */
interface IKey extends IOrigin {
  /*
   * The second shape's angles less the first's.
   */
  difference: readonly [number, number, number];
}
