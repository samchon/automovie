import type { IFreeFlightInertiaSample } from "./IFreeFlightInertiaSample";
import type { IFreeFlightRow } from "./IFreeFlightRow";

/**
 * Lay `2 count` samples on every span between the knots of a flight.
 *
 * @param coarse The table of half as many samples, whose rows are taken over.
 */
export function tabulateFreeFlight(
  knots: readonly number[],
  shape: (second: number) => IFreeFlightInertiaSample,
  count: number,
  coarse?: readonly IFreeFlightRow[],
): IFreeFlightRow[] {
  const steps: number = 2 * count;
  const table: IFreeFlightRow[] = [];
  for (let i: number = 1; i < knots.length; ++i) {
    const from: number = knots[i - 1]!;
    const to: number = knots[i]!;
    for (let j: number = i === 1 ? 0 : 1; j <= steps; ++j) {
      const known: IFreeFlightRow | undefined =
        j % 2 === 0 ? coarse?.[(i - 1) * count + j / 2] : undefined;
      const time: number = j === steps ? to : from + (to - from) * (j / steps);
      table.push(known ?? { time, shape: shape(time) });
    }
  }
  return table;
}
