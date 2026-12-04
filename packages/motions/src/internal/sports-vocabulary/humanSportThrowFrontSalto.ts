import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { salto } from "../../sport/internal/salto";

/*
 * A forward salto to the place the composition gives: one turn in the flight,
 * the body not tucked.
 */
export const humanSportThrowFrontSalto: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["frontSalto"]
> = AutoMovieMotionHumanActionRow.of("frontSalto", salto, {
  way: "forward",
});
