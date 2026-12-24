import type { ILooseCut } from "./ILooseCut";
import type { ILooseSheet } from "./ILooseSheet";

/** Share of a corner that is rounding and no place inside. */
const NONE: number = 1 / 1_073_741_824;

/**
 * Find where a sheet tears: in the triangle of the rig that is drawn farthest, across its pull.
 *
 * With a thread its strain is that along the thread or across it, whichever is greater, and without one
 * the greatest in any direction. The tear goes on from the end of a cut or a tear where the triangle
 * has one from which it can, else through its middle.
 *
 * @param now Places of its points.
 * @param most Strain that it bears.
 * @returns `null` when it holds.
 */
export function tearSheet(
  { mesh: { cells, parents, sides }, rest, sheet, slopes, areas }: ILooseSheet,
  now: Float64Array,
  most: number,
  second: number,
): ILooseCut | null {
  /** Six numbers for each triangle of the rig: its two directions, each times its area. */
  const wholes: Map<number, { readonly sum: Float64Array; area: number; cell: number }> = new Map();
  for (const [cell, parent] of parents.entries()) {
    const whole = wholes.get(parent) ??
      { sum: new Float64Array(6), area: 0, cell };
    wholes.set(parent, whole);
    whole.area += areas[cell];
    if (areas[cell] > areas[whole.cell]) whole.cell = cell;
    for (let corner: number = 0; corner < 3; ++corner)
      for (let k: number = 0; k < 6; ++k)
        whole.sum[k] += areas[cell] * slopes[6 * cell +
        2 * corner +
        Math.floor(k / 3)] * now[3 * cells[3 * cell +
        corner] +
        (k %
        3)];
  }
  let worst: { readonly strain: number; readonly cell: number; readonly way: readonly [number, number] } | null = null;
  for (const { sum, area, cell } of wholes.values()) {
    if (area === 0) continue;
    const [uu, uv, vv]: readonly number[] = [[0, 0], [0, 3], [3, 3]].map(
      ([a, b]) =>
        [0, 1, 2].reduce(
          (total, axis) => total + (sum[a + axis] * sum[b + axis]) / (area * area),
          0,
        ),
    );
    let [square, way]: [number, readonly [number, number]] = uu >= vv
      ? [uu, [1, 0]]
      : [vv, [0, 1]];
    if (sheet.thread === undefined && uv !== 0) {
      const half: number = (uu - vv) / 2;
      const more: number = Math.sqrt(half * half + uv * uv);
      square = (uu + vv) / 2 + more;
      // Of both rows that give the direction the longer one keeps its digits.
      const [x, y]: readonly [number, number] = half > 0
        ? [half + more, uv]
        : [uv, more - half];
      way = [x / Math.sqrt(x * x + y * y), y / Math.sqrt(x * x + y * y)];
    }
    const strain: number = Math.sqrt(square) - 1;
    if (strain > most && (!worst ||
      strain > worst.strain))
      worst = { strain, cell, way };
  }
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
