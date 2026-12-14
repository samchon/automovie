import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** The seated pivot that precedes the ankle's lift. */
export interface ISeatedAnkleCrossRoll {
  /** The supported posture from which the leg lifts. */
  readonly settled: IAutoMovieMotionHumanEntryState;

  /** Preserve both plants while the pelvis turns about the seat socket. */
  read(share: number): IAutoMovieMotionHumanPosture;
}
