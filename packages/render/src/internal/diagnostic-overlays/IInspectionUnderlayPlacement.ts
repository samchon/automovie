import type { IAutoMovieInspectionGrid } from "@automovie/interface";

/**
 * Where the image lies on the floor.
 */
export interface IInspectionUnderlayPlacement {
  /**
   * The image's width on the floor, metres, along its turned x.
   */
  width: number;

  /**
   * The image's height on the floor, metres, along its turned z.
   */
  depth: number;

  /**
   * Floor point under the image's centre, world metres.
   */
  centre: IAutoMovieInspectionGrid.IFloorPoint;

  /**
   * Turn from x toward z in the top view, radians in (-π, π].
   */
  turn: number;

  /**
   * Metres of floor per image pixel.
   */
  metresPerPixel: number;
}
