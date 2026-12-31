import type { IWayKey } from "./IWayKey";

/** Read all departures at one second, eased from each key to the next one with the rate 0 at both. */
export function readDeparture(
  keys: readonly IWayKey[],
  second: number,
  out?: Float64Array,
  spanEnd?: number,
): Float64Array {
  let next: number;
  if (spanEnd !== undefined) {
    next = spanEnd;
  } else {
    next = 1;
    let high = keys.length - 1;
    while (next < high) {
      const middle = next + Math.floor((high - next) / 2);
      if (keys[middle]!.second < second) next = middle + 1;
      else high = middle;
    }
  }
  const from: IWayKey = keys[next - 1]!;
  const to: IWayKey = keys[next]!;
  const target: Float64Array = out ?? new Float64Array(from.departures.length);
  // A held span and a key have stated values. Reconstructing the far
  // key by subtraction and addition can erase a small departure.
  if (second <= from.second || second >= to.second || from.departures === to.departures) {
    target.set(second <= from.second ? from.departures : to.departures);
    return target;
  }
  const part: number = (second - from.second) / (to.second - from.second);
  const share: number = part * part * (3 - 2 * part);
  const count: number = from.departures.length;
  for (let k: number = 0; k < count; ++k) {
    const base: number = from.departures[k]!;
    target[k] = base + share * (to.departures[k]! - base);
  }
  return target;
}
