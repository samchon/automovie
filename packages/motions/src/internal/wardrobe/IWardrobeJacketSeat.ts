import type { IAutoMovieMotionHumanPartCustodyPlace } from "@automovie/interface";

/** The admitted jacket seat: its measured reach and the collar placement it binds. */
export interface IWardrobeJacketSeat {
  /** Held socket travel to the collar, in meters. */
  reach: number;

  /** The collar placement between the caller's start, worn and end instants. */
  props<Instant extends string>(
    start: Instant,
    worn: Instant,
    end: Instant,
  ): IAutoMovieMotionHumanPartCustodyPlace<Instant>["props"];
}
