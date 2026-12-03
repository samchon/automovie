import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { HUMAN_SHAPE_BLEND_ZERO as ZERO } from "./HUMAN_SHAPE_BLEND_ZERO";
import type {
  IHumanShapeBlendOrigin as IOrigin,
} from "./IHumanShapeBlendOrigin";
import { blendHumanShapeDeltas as blend } from "./blendHumanShapeDeltas";
import { humanShapeBlendBones as bonesOf } from "./humanShapeBlendBones";

/*
 * Bind the source angles and output bone order for a moving target whose bone
 * names are known in preparation.
 */
export function prepareHumanShapeBlendTo(
  from: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
  targetShape: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
): (
  weight: number,
  to: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
) => IAutoMovieMotionHumanPosture["joints"] {
  const origins: IOrigin[] = bonesOf(from, targetShape).map((bone): IOrigin => {
    const a: readonly [number, number, number] = from[bone] ?? ZERO;
    return { bone, origin: [a[0], a[1], a[2]] };
  });
  return (weight, to): IAutoMovieMotionHumanPosture["joints"] => {
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, origin } of origins) {
      const target: readonly [number, number, number] = to[bone] ?? ZERO;
      out[bone] = blend(
        origin,
        target[0] - origin[0],
        target[1] - origin[1],
        target[2] - origin[2],
        weight,
      );
    }
    return out;
  };
}
