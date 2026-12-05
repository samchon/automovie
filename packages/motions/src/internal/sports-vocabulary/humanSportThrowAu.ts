import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { CARTWHEEL_LAW } from "../gymnastics-wheel/CARTWHEEL_LAW";

/**
 * Capoeira's aú: a cartwheel to the left through both hands. Takes 1.6 s by
 * default (`cartwheel.SECONDS`, provisional).
 */
export const humanSportThrowAu: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["au"]
> = AutoMovieMotionHumanActionRow.of("au", CARTWHEEL_LAW, {
  to: "left",
});
