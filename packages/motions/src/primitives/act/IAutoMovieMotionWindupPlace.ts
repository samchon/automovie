import type { IAutoMovieFrameOffset } from "@automovie/interface";

/** The end turns at a place, as in a machine whose end decides every joint. */
export interface IAutoMovieMotionWindupPlace {
  /** The variant. */
  readonly type: "place";

  /** Where it turns, in the axes of the target at the contact, metres. */
  readonly turn: IAutoMovieFrameOffset.IShift;
}
