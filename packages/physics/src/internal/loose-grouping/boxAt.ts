import type { AutoMoviePhysicsLooseGrouping } from "../../services/AutoMoviePhysicsLooseGrouping";

/** Read the box that covers a second, or `null` where none is known. */
export function boxAt(
  boxes: AutoMoviePhysicsLooseGrouping.IBoxes | null,
  second: number,
): Float64Array | null {
  if (
    !boxes ||
    !(second >= boxes.times[0]!) ||
    second > boxes.times[boxes.times.length - 1]!
  )
    return null;
  let [low, high]: [number, number] = [0, boxes.times.length - 1];
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (boxes.times[middle]! <= second) low = middle;
    else high = middle;
  }
  return boxes.boxes.subarray(6 * low, 6 * low + 6);
}
