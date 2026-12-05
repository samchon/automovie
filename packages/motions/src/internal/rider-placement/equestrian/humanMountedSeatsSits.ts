import type { IAutoMovieMotionHumanMounted } from "@automovie/interface";

/**
 * Whether a seat kind bears on the seat.
 * Parameter seat: The seat kind.
 * Returns: True for the seats sat on: entered, aside, basic and descent.
 */
export function humanMountedSeatsSits(seat: IAutoMovieMotionHumanMounted.Seat): boolean {
  return (
    seat === "entered" ||
    seat === "aside" ||
    seat === "basic" ||
    seat === "descent"
  );
}
