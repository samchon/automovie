import type { IAutoMovieVector3 } from "@automovie/interface";

/** A box and the direction it is seen from. */
export interface IBoxFitProps {
  /** Half the box's size along each world axis, metres, not all zero. */
  halfExtent: IAutoMovieVector3;

  /** Direction from the target to the eye, of any length. */
  back: IAutoMovieVector3;

  /** Picture-up in the world, not parallel to `back`. */
  up: IAutoMovieVector3;

  /** Picture width over height. */
  aspect: number;

  /** What the box's picture is multiplied by; one touches the edge. */
  margin: number;

  /** Vertical field of view in degrees, or null for a parallel view. */
  fovDeg: number | null;

  /** Depth that is to stay drawn behind the box where it can, metres. */
  far: number;
}
