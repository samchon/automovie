import type {
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";
import { AutoMovieMotionHumanHandling } from "../../../handling/AutoMovieMotionHumanHandling";
import { byNock } from "./byNock";

/** The preceding pickup is weighed against the same socket as the placement. */
export function humanArcheryNockArrowPlaying(
  params: IAutoMovieMotionHumanLexiconParams["archery"]["nockArrow"],
): IAutoMovieMotionHumanPlaying<
  IAutoMovieMotionHumanLexiconParams["archery"]["nockArrow"]
> {
  return {
    ...AutoMovieMotionHumanHandling.putDownPlaying(byNock(params)),
    name: "nockArrow",
  };
}
