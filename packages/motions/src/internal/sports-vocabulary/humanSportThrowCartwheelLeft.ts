import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { cartwheel } from "../../sport/internal/cartwheel";

/*
 * A cartwheel to the performer's left: one sideways turn over a foot, the two
 * hands and the other foot. Takes 1.6 s by default (`cartwheel.SECONDS`,
 * provisional).
 */
export const humanSportThrowCartwheelLeft: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["cartwheelLeft"]
> = AutoMovieMotionHumanActionRow.of("cartwheelLeft", cartwheel, {
  to: "left",
});
