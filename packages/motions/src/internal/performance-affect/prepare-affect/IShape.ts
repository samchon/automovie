import type { IAutoMovieRandom } from "@automovie/interface";

/** What shapes a display: its length, its amplitude and its draws. */
export interface IShape {
  length: number;
  amplitude: number;
  random: IAutoMovieRandom;
}
