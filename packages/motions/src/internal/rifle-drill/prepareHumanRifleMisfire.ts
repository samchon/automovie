import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { prepareHumanRifleFire } from "./prepareHumanRifleFire";

/**
 * Row of `prepareHumanRifleFire` with `outcome` fixed to `"misfire"`.
 *
 * Emits `misfire` at the decisive trigger snap with no recoil kick and no
 * `break` or `risen` discharge events.
 */
export function prepareHumanRifleMisfire(
  context: IAutoMovieMotionHumanActionContext<{
    rifle: string;
    hand?: AutoMovieHumanSide;
    target?: IAutoMovieMotionTarget;
    hold?: number;
  }>,
): ReturnType<typeof prepareHumanRifleFire> {
  return prepareHumanRifleFire({
    ...context,
    params: { ...context.params, outcome: "misfire" },
  });
}
