import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A step of the pelvis: its height to the tread contact, its place to the
 * middle of this contact and the next.
 */
export interface IStep {
  contact: number;
  height: (t: number) => number;
  end: number;
  place: (t: number) => IAutoMovieVector3;
}
