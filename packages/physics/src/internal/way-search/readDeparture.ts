import type { IWayCurve } from "./IWayCurve";

/** Read all departures at one share of the interval. */
export function readDeparture(
  { loads, square, cube }: IWayCurve,
  share: number,
): Float64Array {
  const out: Float64Array = square.map(
    (value, freedom) => share ** 2 * (value + share * cube[freedom]!),
  );
  for (const { share: from, jump } of loads) {
    if (from >= share) break;
    const bend: number = ((share - from) ** 2 * (share - from)) / 6;
    for (const [freedom, value] of jump.entries())
      out[freedom]! +=
      bend * value;
  }
  return out;
}
