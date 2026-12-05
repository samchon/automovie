import type { IAutoMovieMotionHumanMounted } from "@automovie/interface";

/**
 * Whether a seat kind is out of the saddle.
 * Parameter seat: The seat kind.
 * Returns: True for the two-point seat, the racing crouch, standing and the
 * bank's ascent.
 */
export function humanMountedStirrupsFree(seat: IAutoMovieMotionHumanMounted.Seat): boolean {
  return (
    seat === "twoPoint" ||
    seat === "crouch" ||
    seat === "standing" ||
    seat === "ascent"
  );
}
