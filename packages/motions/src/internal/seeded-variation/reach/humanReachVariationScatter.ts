import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../../authoring/AutoMovieMotionHumanVariation";
import { HUMAN_REACH_VARIATION_LEAST } from "./HUMAN_REACH_VARIATION_LEAST";
import { HUMAN_REACH_VARIATION_NONE } from "./HUMAN_REACH_VARIATION_NONE";
import { humanReachVariationKey } from "./humanReachVariationKey";
import type { IHumanReachVariationScattered } from "./IHumanReachVariationScattered";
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
): IHumanReachVariationScattered {
  const move: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    props.to,
    props.from,
  );
  const distance: number = AutoMovieEngineVector3.length(move);
  if (distance < HUMAN_REACH_VARIATION_LEAST) return HUMAN_REACH_VARIATION_NONE;
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    move,
    1 / distance,
  );
  const room: number | undefined = prepareHumanReachVariationWidth(props.goal)(
    props.rotation,
    direction,
  );
  if (room === undefined) return HUMAN_REACH_VARIATION_NONE;
  const accurate: IAutoMovieMotionHumanVariation.IAccurate =
    AutoMovieMotionHumanVariation.accuracy(context, {
      distance,
      target: room,
    });
  // One truncated component along the move, its spread shrunk until it
  // fits half the tolerance's width, so no draw piles up at the bound.
  const drawn: IAutoMovieMotionHumanVariation.IOffsetted =
    AutoMovieMotionHumanVariation.offset(context, {
      key: `${humanReachVariationKey(props.goal)}.scatter/${props.channel}`,
      deviation: accurate.scatter,
      bound: room / 2,
      dimensions: 1,
    });
  return {
    offset: AutoMovieEngineVector3.scale(direction, drawn.offset[0]!),
    variations: [...accurate.uses, drawn.use],
  };
}
