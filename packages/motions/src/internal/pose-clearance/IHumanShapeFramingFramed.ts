import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A placed shape's bounding sphere and, for a hull, its face planes and the
 * frame they are read in.
 */
export interface IHumanShapeFramingFramed {
  /**
   * The centre of a sphere the shape lies inside, world metres.
   */
  centre: IAutoMovieVector3;

  /**
   * That sphere's radius, metres.
   */
  radius: number;

  /**
   * A hull's face planes in its own frame, four numbers each: the outward
   * unit normal and the offset along it; absent for any other shape.
   */
  faces?: Float64Array;

  /**
   * The world point a hull's own frame is centred on.
   */
  origin?: IAutoMovieVector3;

  /**
   * The rotation from the world into a hull's own frame.
   */
  inverse?: IAutoMovieQuaternion;
}
