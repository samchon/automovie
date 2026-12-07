import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWipe,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../../authoring/AutoMovieMotionHumanBalance";
import { bound } from "./bound";

/**
 * The authored balance, kept by its part from the palm's landing to its lift
 * or the author's own events; none unless the author asks.
 */
export function balanced(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams>,
  phases: IAutoMovieMotionHumanPhases<string>,
  arm: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart[] {
  const balance: IAutoMovieMotionHumanBalance | undefined =
    context.params.balance;
  if (balance === undefined) return [];
  return [
    AutoMovieMotionHumanBalance.keep(
      AutoMovieMotionHumanAuthoring.over(context, [arm]),
      {
        phases,
        ...(balance.by === undefined ? {} : { by: balance.by }),
        start: bound(balance.from, "strokeStart", "balance.from"),
        end: bound(balance.to, "strokeEnd", "balance.to"),
      },
    ),
  ];
}
