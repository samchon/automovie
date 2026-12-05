import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { bowlingSlideHumanSportThrow } from "../bowling/bowlingSlideHumanSportThrow";

/**
 * Slide on the supporting foot before a delivery.
 */
export const humanSportThrowBowlingSlide: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["bowlingSlide"]
> = bowlingSlideHumanSportThrow;
