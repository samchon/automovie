import type { AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

/** A pair of a motion check that is not decided yet. */
export interface IOpenPair {
  /** What comes next for it: its deforming surfaces, or the instants between. */
  readonly next: "deforming" | "between";

  /** The time of the span in which the two may meet, where physics gave it already. */
  readonly meeting?: AutoMoviePhysicsSurfaceGap.IMeeting;
}
