import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetScattered,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanVariationStrike } from "../seeded-variation/humanVariationStrike";
import { motionHumanVariation } from "../seeded-variation/motionHumanVariation";
import { varyAccuracy as varyHumanAccuracy } from "../motion-compiler/variation/varyAccuracy";
import { varyOffset as varyHumanOffset } from "../motion-compiler/variation/varyOffset";
import { IDENTITY } from "./IDENTITY";
import { measureFrameTargetDistance } from "./measureFrameTargetDistance";

/**
 * Draw where a performance of an aimed movement lands beside its target.
 *
 * An aimed limb scatters by the endpoint error of a movement as long as its
 * reach, stopped on a point.
 */
export function readScatteredFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  { of, scatter }: IAutoMovieMotionFrameTargetScattered,
): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
  if (scatter.type === "region") {
    const source: ReturnType<typeof motionHumanVariation> =
      motionHumanVariation(context, scatter.manner);
    return source.success
      ? {
          ...source,
          value: {
            type: "surfacePatch",
            of,
            placement: {
              type: "offset",
              ...humanVariationStrike(source.value, scatter.key, scatter),
            },
          },
        }
      : source;
  }
  if (scatter.type === "deviation") return draw(scatter);
  const reach: ReturnType<typeof measureFrameTargetDistance> =
    measureFrameTargetDistance(context, "target.scatter.reach", scatter.reach);
  if (!reach.success) return reach;
  const bound: ReturnType<typeof measureFrameTargetDistance> =
    measureFrameTargetDistance(context, "target.scatter.bound", scatter.bound);
  if (!bound.success) return bound;
  const accuracy: ReturnType<typeof varyHumanAccuracy> = varyHumanAccuracy(
    context,
    { distance: reach.value, target: 0 },
  );
  return accuracy.success
    ? withContactWarnings(
        draw({
          key: scatter.key,
          deviation: accuracy.value.scatter,
          bound: bound.value,
          dimensions: scatter.dimensions,
        }),
        reach,
        bound,
        accuracy,
      )
    : accuracy;

  /** Two components lie in the tangent plane and the third leaves it. */
  function draw(
    offset: IAutoMovieMotionHumanVariation.IOffset,
  ): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
    const drawn: ReturnType<typeof varyHumanOffset> = varyHumanOffset(
      context,
      offset,
    );
    if (!drawn.success) return drawn;
    const [x = 0, z = 0, y = 0]: readonly number[] = drawn.value.offset;
    return {
      ...drawn,
      value: {
        type: "offset",
        of,
        transform: { position: { x, y, z }, rotation: IDENTITY },
      },
    };
  }
}
