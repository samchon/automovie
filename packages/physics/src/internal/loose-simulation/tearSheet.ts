import type { ILooseCut } from "./ILooseCut";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseTension } from "./ILooseTension";
import { strainSheet } from "./strainSheet";

/** Share of a corner that is rounding and no place inside. */
const NONE: number = 1 / 1_073_741_824;

/**
 * Find where a sheet tears: in the triangle of the rig that is drawn farthest, across its pull.
 *
 * The tear goes on from the end of a cut or a tear where the triangle
 * has one from which it can, else through its middle.
 *
 * @param nowOrStrains Places of its points, or precomputed cell strains from `strainSheet`.
 * @param most Strain that it bears.
 * @returns `null` when it holds.
 */
export function tearSheet(
  sheet: ILooseSheet,
  nowOrStrains: Float64Array | ReadonlyMap<number, ILooseTension>,
  most: number,
  second: number,
): ILooseCut | null {
  const { mesh: { cells, sides }, rest, slopes } = sheet;
  const strains: ReadonlyMap<number, ILooseTension> =
    nowOrStrains instanceof Float64Array
      ? strainSheet(sheet, nowOrStrains)
      : nowOrStrains;
  let worst: ILooseTension | null = null;
  for (const own of strains.values())
    if (own.strain > most && (!worst || own.strain > worst.strain)) worst = own;
  if (!worst) return null;

  const { cell, way: [x, y] } = worst;
  const corners: readonly number[] = [
    ...cells.subarray(3 * cell, 3 * cell + 3),
  ];
  /** How the weight of each corner changes across the pull. */
  const rates: readonly number[] = corners.map(
    (_, corner) => slopes[6 * cell + 2 * corner + 1] * x - slopes[6 * cell + 2 * corner] * y,
  );
  /** Go across the pull until a side is met. */
  function leave(weights: readonly number[], sign: number): readonly number[] {
    const far: number = Math.min(
      ...weights.map((weight, k) => (sign * rates[k] < 0 ? weight / (-sign * rates[k]) : Infinity)),
    );
    return weights.map((weight, k) => weight + sign * far * rates[k]);
  }
  const ends: ReadonlySet<number> = new Set(
    sides.filter((side) => side.second <= second).flatMap(({ a, b }) => [a, b]),
  );
  function place(weights: readonly number[]): ILooseCut.IPlace {
    return {
      cell,
      place: [0, 1, 2].map((axis) =>
        corners.reduce(
          (sum, corner, k) => sum + weights[k] * rest[3 * corner + axis],
          0,
        ),
      ),
    };
  }
  for (const [k, corner] of corners.entries()) {
    if (!ends.has(corner)) continue;
    const others: readonly number[] = rates.filter((_, other) => other !== k);
    const sign: number | undefined = [1, -1].find((one) =>
      others.every((rate) => one * rate > NONE * Math.abs(rates[k])),
    );
    if (sign !== undefined)
      return { from: { point: corner }, to: place(leave(corners.map((
      _,
      other,
    ) => Number(other === k)), sign)), second, statement: -1 };
  }
  const middle: readonly number[] = [1 / 3, 1 / 3, 1 / 3];
  return {
    from: place(leave(middle, -1)),
    to: place(leave(middle, 1)),
    second,
    statement: -1,
  };
}
