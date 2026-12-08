import {
  AutoMovieMotionHumanWeapon,
} from "../../../authoring/AutoMovieMotionHumanWeapon";

/** Staged-blade kinds a lexicon stage beat names; a guard is no lexicon beat. */
export type StageKind = Exclude<
  AutoMovieMotionHumanWeapon.StagedBlade["type"],
  "guard"
>;
