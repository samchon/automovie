import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { bowlingSlideHumanSportThrow } from "../../sport/internal/bowlingSlideHumanSportThrow";

/*
 * Slide on the supporting foot before a delivery.
 */
export const humanSportThrowBowlingSlide: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["bowlingSlide"]
> = bowlingSlideHumanSportThrow;
