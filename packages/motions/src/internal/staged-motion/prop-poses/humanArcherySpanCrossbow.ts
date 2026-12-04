import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { operate } from "../../../affordance/internal/operate";
import { AutoMovieMotionHumanActionRow } from "../../../law/AutoMovieMotionHumanActionRow";

/*
 * Span a crossbow by its string or its crank.
 */
export const humanArcherySpanCrossbow: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["archery"]["spanCrossbow"]
> = AutoMovieMotionHumanActionRow.of("spanCrossbow", operate, {});
