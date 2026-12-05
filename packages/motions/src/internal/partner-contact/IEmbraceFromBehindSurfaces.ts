import type { IAutoMovieVector3, IAutoMovieMotionHumanColliders } from "@automovie/interface";

/**
 * The partner's surfaces the embrace bears on: the torso's colliders (the
 * back the chest lies on), the shoulder region's bone's colliders (the
 * shoulder the head rests on) and the region's point on them (where the chin
 * goes).
 */
export interface IEmbraceFromBehindSurfaces {
  /**
   * The signed distance to the partner's torso colliders.
   */
  back: (
    point: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanColliders.IDistance;

  /**
   * The signed distance to the colliders of the shoulder region's bone.
   */
  top: (point: IAutoMovieVector3) => IAutoMovieMotionHumanColliders.IDistance;

  /**
   * The shoulder region's point, world metres.
   */
  rest: IAutoMovieVector3;
}
