import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { varyAccuracy as varyHumanAccuracy } from "../../motion-compiler/variation/varyAccuracy";
import { varyOffset as varyHumanOffset } from "../../motion-compiler/variation/varyOffset";
import { HUMAN_REACH_VARIATION_LEAST } from "./HUMAN_REACH_VARIATION_LEAST";
import { HUMAN_REACH_VARIATION_NONE } from "./HUMAN_REACH_VARIATION_NONE";
import type { IHumanReachVariationScattered } from "./IHumanReachVariationScattered";
import { humanReachVariationKey } from "./humanReachVariationKey";
import { prepareHumanReachVariationWidth } from "./prepareHumanReachVariationWidth";

/**
 * Draw an endpoint shift along the aimed movement.
 *
 * The shift is in world metres and fits half the goal's width along the move.
 * A negligible move or an absent tolerance has no scatter.
 */
export function humanReachVariationScatter(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    goal: IAutoMovieMotionHumanEffectorGoal;
    rotation: IAutoMovieQuaternion;
    from: IAutoMovieVector3;
    to: IAutoMovieVector3;
    channel: string;
  },
): IAutoMovieResult<IHumanReachVariationScattered, IAutoMovieMotionError, null> {
  const move: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    props.to,
    props.from,
  );
  const distance: number = AutoMovieCoreVector3.length(move);
  if (distance < HUMAN_REACH_VARIATION_LEAST)
    return { success: true, value: HUMAN_REACH_VARIATION_NONE };
  const direction: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    move,
    1 / distance,
  );
  const width = prepareHumanReachVariationWidth(context, props.goal,
    props.rotation,
    direction,
  );
  if (!width.success) return width;
  const room: number | undefined = width.value;
  if (room === undefined)
    return { success: true, value: HUMAN_REACH_VARIATION_NONE };
  const accurate: ReturnType<typeof varyHumanAccuracy> = varyHumanAccuracy(context, {
    distance,
    target: room,
  });
  if (!accurate.success) return accurate;
  // One truncated component along the move, its spread shrunk until it
  // fits half the tolerance's width, so no draw piles up at the bound.
  const drawn: ReturnType<typeof varyHumanOffset> = varyHumanOffset(context, {
    key: `${humanReachVariationKey(props.goal)}.scatter/${props.channel}`,
    deviation: accurate.value.scatter,
    bound: room / 2,
    dimensions: 1,
  });
  const result: IAutoMovieResult<IHumanReachVariationScattered, IAutoMovieMotionError, null> = !drawn.success
    ? drawn
    : {
        ...drawn,
        value: {
          offset: AutoMovieCoreVector3.scale(direction, drawn.value.offset[0]!),
          variations: [...accurate.value.uses, drawn.value.use],
        },
      };
  return accurate.warnings === undefined
    ? result
    : {
        ...result,
        warnings: [...accurate.warnings, ...(result.warnings ?? [])],
      };
}
