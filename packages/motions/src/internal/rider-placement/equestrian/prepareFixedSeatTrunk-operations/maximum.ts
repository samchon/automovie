import type { FixedSeatPair } from "../FixedSeatPair";

/**
 * The greater of the two shoulder-to-site distances squared.
 */
export function maximum(reading: FixedSeatPair): number {
  return Math.max(reading[0], reading[1]);
}
