import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { CARTWHEEL_LAW } from "../gymnastics-wheel/CARTWHEEL_LAW";

/**
 * A cartwheel to the performer's right. Takes 1.6 s by default
 * (`cartwheel.SECONDS`, provisional).
 */
export const humanSportThrowCartwheelRight: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["cartwheelRight"]
> = AutoMovieMotionHumanActionRow.of("cartwheelRight", CARTWHEEL_LAW, {
  to: "right",
});
