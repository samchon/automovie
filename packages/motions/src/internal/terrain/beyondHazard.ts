import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

/**
 * A place on the floor about something in the way, measured from its middle along the way
 * past it.
 *
 * @param hazard The middle of what is in the way.
 * @param to Where the way leads.
 * @param across The distance to the left of the way.
 * @param along The distance along the way, negative before the middle.
 */
export function beyondHazard(
  hazard: IAutoMovieMotionFrameTarget, to: IAutoMovieMotionFrameTarget,
  across: IAutoMovieMotionFrameTargetProportional.IDistance, along?: IAutoMovieMotionFrameTargetProportional.IDistance,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: hazard,
    axes: "heading",
    toward: to,
    x: across,
    ...(along === undefined ? {} : { z: along }),
  };
}
