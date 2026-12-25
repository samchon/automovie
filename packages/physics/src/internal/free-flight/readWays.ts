import type { IFlightWay } from "./IFlightWay";

/** Write the state at a second of movements that lie behind each other. */
export function readWays(
  ways: readonly IFlightWay[],
  second: number,
  out: Float64Array,
): void {
  let [low, high]: [number, number] = [0, ways.length - 1];
  while (low < high) {
    const middle: number = (low + high) >> 1;
    if (ways[middle].end < second) low = middle + 1;
    else high = middle;
  }
  ways[low].read(second, out);
}
