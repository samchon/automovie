import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

/** Hold an exact rest state with no integration knots in its interior. */
export function heldSlide(
  start: number,
  end: number,
  h: number,
  distance: number,
): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
  const times: readonly number[] = start === end ? [start] : [start, end];
  return {
    start,
    end,
    h,
    knots: times.length,
    times,
    at: (): IAutoMovieIntegrateMotionTrajectory.IState => ({
      x: [distance, 0],
      q: null,
    }),
  };
}
