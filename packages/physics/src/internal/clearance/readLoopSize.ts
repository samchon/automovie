import type { IClearancePair } from "./IClearancePair";
import { placePoint } from "./placePoint";

/**
 * Read how large a closed loop is at a pose: the greatest distance of its two ends from
 * the link that carries both.
 */
export function readLoopSize({ a, b, common }: IClearancePair, places: Float64Array, scratch: Float64Array): number {
  let size: number = 0;
  for (const { link, ball } of [a, b]) {
    placePoint(places, 7 * link, ball, 0, scratch);
    const from: number = 7 * common;
    size = Math.max(size, ball[3]! + (common < 0
      ? Math.hypot(scratch[0]!, scratch[1]!, scratch[2]!)
      : Math.hypot(scratch[0]! - places[from]!, scratch[1]! - places[from + 1]!, scratch[2]! - places[from + 2]!)));
  }
  return size;
}
