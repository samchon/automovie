import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_ARCHERY_PRESENT_BOW } from "./presets/HUMAN_ARCHERY_PRESENT_BOW";
import { humanWeaponPresentPresent } from "./HumanWeaponPresent";

/**
 * Hold the bow out in one hand on the line from the face to the target.
 */
export const humanArcheryPresentBow: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["archery"]["presentBow"]
> = AutoMovieMotionHumanActionRow.of(
  "presentBow",
  humanWeaponPresentPresent,
  HUMAN_ARCHERY_PRESENT_BOW,
);
