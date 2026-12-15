import {
  AutoMovieMotionHumanWeapon,
} from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";

/** Staged-blade kinds a lexicon stage beat names; a guard is no lexicon beat. */
export type StageKind = Exclude<
  AutoMovieMotionHumanWeapon.StagedBlade["type"],
  "guard"
>;
