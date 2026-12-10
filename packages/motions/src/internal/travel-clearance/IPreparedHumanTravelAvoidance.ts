import type { IAutoMovieMotionHumanActionContext, IAutoMovieVector3 } from "@automovie/interface";

/** An admitted floor route and, when requested, its displayed-clearance audit. */
export interface IPreparedHumanTravelAvoidance<Params> {
  context: IAutoMovieMotionHumanActionContext<Params>;
  inspect?: (read: (t: number) => Pick<IAutoMovieVector3, "x" | "z">, end: number) => void;
}
