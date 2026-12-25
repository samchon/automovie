import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseTension } from "./ILooseTension";

/**
 * Read how far each triangle of the rig is drawn, also when it was divided.
 *
 * With a thread its strain is that along the thread or across it, whichever is greater, and without one
 * the greatest in any direction. A triangle without an area has none.
 *
 * @param now Places of the points of the sheet.
 */
export function strainSheet(
  { mesh: { cells, parents }, sheet, slopes, areas }: ILooseSheet,
  now: Float64Array,
): ReadonlyMap<number, ILooseTension> {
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
        whole.sum[k] +=
          areas[cell] *
          slopes[6 * cell + 2 * corner + Math.floor(k / 3)] *
          now[3 * cells[3 * cell + corner] + (k % 3)];
  }
  const out: Map<number, ILooseTension> = new Map();
  for (const [parent, { sum, area, cell }] of wholes) {
    if (area === 0) continue;
    const [uu, uv, vv]: readonly number[] = [[0, 0], [0, 3], [3, 3]].map(
      ([a, b]) =>
        [0, 1, 2].reduce(
          (total, axis) => total + (sum[a + axis] * sum[b + axis]) / (area * area),
          0,
        ),
    );
    let [square, way]: [number, readonly number[]] = uu >= vv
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
    out.set(parent, { strain: Math.sqrt(square) - 1, cell, way });
  }
  return out;
}
