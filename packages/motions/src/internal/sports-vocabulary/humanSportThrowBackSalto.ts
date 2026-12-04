import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { salto } from "../../sport/internal/salto";

/*
 * A backward salto to the place the composition gives.
 */
export const humanSportThrowBackSalto: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["backSalto"]
> = AutoMovieMotionHumanActionRow.of("backSalto", salto, {
  way: "backward",
});
