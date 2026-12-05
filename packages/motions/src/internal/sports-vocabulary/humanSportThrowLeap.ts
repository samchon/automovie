import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { jump } from "./jump";

/**
 * A rebound, a block, a long jump or a hurdle clearance: a jump to the place
 * the composition gives. The run-up is a run before it; a hurdle's trail leg
 * is not planned, and a high jump's arch over the bar is
 * `HumanGymnastics.fosburyFlop`.
 */
export const humanSportThrowLeap: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["leap"]
> = AutoMovieMotionHumanActionRow.of("leap", jump, {});
