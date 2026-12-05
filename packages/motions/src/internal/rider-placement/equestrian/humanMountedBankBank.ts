import type { IAutoMovieMotionHumanMounted } from "@automovie/interface";

/**
 * Whether a seat kind is a bank seat.
 * Parameter seat: The seat kind.
 * Returns: True for the descent and the ascent.
 */
export function humanMountedBankBank(seat: IAutoMovieMotionHumanMounted.Seat): boolean {
  return seat === "descent" || seat === "ascent";
}
