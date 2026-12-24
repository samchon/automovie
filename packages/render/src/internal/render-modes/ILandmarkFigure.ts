import type { IAutoMovieLandmarkSet } from "@automovie/interface";

import type { ILandmarkPixel } from "./ILandmarkPixel";

/** One body's points of its landmark set in the picture's pixels. */
export interface ILandmarkFigure {
  /** What is drawn between the points. */
  readonly set: Pick<IAutoMovieLandmarkSet, "layers" | "height">;

  /** The points by their ids. One that has no place in the picture is absent. */
  readonly points: ReadonlyMap<string, ILandmarkPixel>;
}
