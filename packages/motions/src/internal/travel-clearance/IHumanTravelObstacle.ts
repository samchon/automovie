import type { IAutoMovieCrowdAgent, IAutoMovieVector3 } from "@automovie/interface";

/** One floor obstacle and its time-indexed clearance witness. */
export interface IHumanTravelObstacle {
  subject: string;
  obstacle: IAutoMovieCrowdAgent.IObstacle;
  radius: number;
  center(t: number): IAutoMovieVector3;
  distance(point: IAutoMovieVector3, t: number): number;
  /** The closest relative chord position, expressed as a share of the cell. */
  closest(from: IAutoMovieVector3, to: IAutoMovieVector3, start: number, end: number): number;
}
