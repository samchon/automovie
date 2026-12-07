import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
} from "@automovie/interface";

/**
 * A fixture shape placed in the world with its bounds.
 */
export interface IFixtureShape {
  /**
   * The shape in the fixture's frame.
   */
  shape: IAutoMoviePhysicalShape;

  /**
   * Its world bounds.
   */
  bounds: IAutoMoviePhysicalShapeBounds.IResult;
}
