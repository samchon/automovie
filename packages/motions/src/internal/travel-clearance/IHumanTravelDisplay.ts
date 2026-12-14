import type { IAutoMovieVector3 } from "@automovie/interface";

/** The displayed pelvis path and the event seconds on an action's local clock. */
export interface IHumanTravelDisplay {
  read: (t: number) => Pick<IAutoMovieVector3, "x" | "z">;
  end: number;
  knots: readonly number[];
}
