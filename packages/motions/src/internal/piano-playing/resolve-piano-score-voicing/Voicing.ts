import type { IAutoMovieMotionHumanPianoScore, IAutoMovieVector3, IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { Note as ResolvePianoScoreVoicingNote } from "./Note";

/**
 * One or more co-timed key contacts on a hand.
 */
export interface Voicing {
  /**
   * The first note supplies the shared hand and time interval.
   */
  score: IAutoMovieMotionHumanPianoScore.INote;
  /**
   * The distinct keys and digits pressed together.
   */
  notes: readonly ResolvePianoScoreVoicingNote[];
  /**
   * The first key's outward normal for hand transport.
   */
  normal: IAutoMovieVector3;
  /**
   * The common physical wrist goal.
   */
  arm: IAutoMovieHumanLimbGoal;
  /**
   * The pressing and idle digit seeds for the voicing.
   */
  shape: IAutoMovieMotionHumanPosture["joints"];
  /**
   * At-rest fitted hand shapes for the first contact and final release.
   */
  ends: [
    IAutoMovieMotionHumanPosture["joints"],
    IAutoMovieMotionHumanPosture["joints"],
  ];
}
