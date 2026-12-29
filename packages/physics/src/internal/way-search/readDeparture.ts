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
    while (next + 1 < keys.length && keys[next]!.second < second) ++next;
  }
  const from: IWayKey = keys[next - 1]!;
  const to: IWayKey = keys[next]!;
  const part: number = (second - from.second) / (to.second - from.second);
  const share: number = part * part * (3 - 2 * part);
  const count: number = from.departures.length;
  const target: Float64Array = out ?? new Float64Array(count);
  for (let k: number = 0; k < count; ++k) {
    const base: number = from.departures[k]!;
    target[k] = base + share * (to.departures[k]! - base);
  }
  return target;
}
