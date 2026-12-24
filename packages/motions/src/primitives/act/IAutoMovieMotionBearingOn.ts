import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
} from "@automovie/interface";

/** The end stands on a stated place. */
export interface IAutoMovieMotionBearingOn {
  /** The variant. */
  readonly type: "on";

  /** Site of the end. */
  readonly end: IAutoMovieFrameReference;

  /** What it stands on, a site whose normal faces that of the end. */
  readonly on: IAutoMovieFrameReference;

  /** What it may do there. Absent, what both sites state. */
  readonly hold?: IAutoMovieDirections;

  /** From when on, which is no later than the meeting with the target. */
  readonly since: IAutoMovieInstantReference;

  /** Until when. `null`, to the end of the staging. */
  readonly until: IAutoMovieInstantReference | null;
}
