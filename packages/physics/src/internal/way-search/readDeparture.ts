import type { IWayKey } from "./IWayKey";

/** Read all departures at one second, eased from each key to the next one with the rate 0 at both. */
export function readDeparture(
  keys: readonly IWayKey[],
  second: number,
): Float64Array {
  const next: number = Math.max(
    1,
    keys.findIndex((key) => key.second >= second),
  );
  const [from, to]: readonly [IWayKey, IWayKey] = [
    keys[next - 1]!,
    keys[next]!,
  ];
  const part: number = (second - from.second) / (to.second - from.second);
  const share: number = part * part * (3 - 2 * part);
  return from.departures.map(
    (value, k) => value + share * (to.departures[k]! - value),
  );
}
