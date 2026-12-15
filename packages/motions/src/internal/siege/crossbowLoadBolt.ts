import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { AutoMovieMotionHumanCrossbow } from "../../templates/siege/AutoMovieMotionHumanCrossbow";

/**
 * Seat a held crossbow bolt onto the crossbow's `nock` socket by the bolt's
 * own `nock` socket, as a row of `AutoMovieMotionHumanHandling.putDown`.
 */
export function crossbowLoadBolt(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCrossbow.ILoadBolt>,
): ReturnType<typeof AutoMovieMotionHumanHandling.putDown> {
  const putDownParams: IAutoMovieMotionHumanPutDown.IParams = {
    prop: context.params.bolt,
    ...(context.params.hand === undefined ? {} : { hand: context.params.hand }),
    onto: {
      prop: context.params.crossbow,
      point: "nock",
      via: "nock",
    },
  };
  return AutoMovieMotionHumanHandling.putDown({
    ...context,
    params: putDownParams,
  });
}
