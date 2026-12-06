import type { IAutoMovieInspectionGrid } from "@automovie/interface";

/**
 * A floor rectangle as written, with its options.
 */
export interface IFloorText {
  /**
   * Corner with the first-written coordinates.
   */
  min: IAutoMovieInspectionGrid.IFloorPoint;

  /**
   * Corner with the last-written coordinates.
   */
  max: IAutoMovieInspectionGrid.IFloorPoint;

  /**
   * The `@key=value` options by key.
   */
  options: Map<string, number>;
}
