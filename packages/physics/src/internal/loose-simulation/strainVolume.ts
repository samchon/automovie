import type { ILooseTension } from "./ILooseTension";
import type { ILooseVolume } from "./ILooseVolume";
import { deformCell } from "./deformCell";
import { readPrincipal } from "./readPrincipal";

/**
 * Read how far each tetrahedron of the rig is drawn in any direction, also when it was divided.
 *
 * One without a volume has no strain.
 *
 * @param now Places of the points of the volume.
 */
export function strainVolume(
  { mesh: { cells, parents }, slopes, sizes }: ILooseVolume,
  now: Float64Array,
): ReadonlyMap<number, ILooseTension> {
  /** Nine numbers for each tetrahedron of the rig: its change of shape times its size. */
  const wholes: Map<number, { readonly sum: Float64Array; size: number; cell: number }> = new Map();
  for (const [cell, parent] of parents.entries()) {
    const whole = wholes.get(parent) ??
      { sum: new Float64Array(9), size: 0, cell };
    wholes.set(parent, whole);
    whole.size += sizes[cell];
    if (sizes[cell] > sizes[whole.cell]) whole.cell = cell;
    const own: Float64Array = deformCell(
      now,
      slopes,
      12 * cell,
      cells.subarray(4 * cell, 4 * cell + 4),
    );
    for (const [k, value] of own.entries()) whole.sum[k] += sizes[cell] * value;
  }
  const out: Map<number, ILooseTension> = new Map();
  for (const [parent, { sum, size, cell }] of wholes) {
    if (size === 0) continue;
    const square: readonly number[] = Array.from({ length: 9 }, (_, k) =>
      [0, 3, 6].reduce(
        (total, row) =>
          total + (sum[row + Math.floor(k / 3)] * sum[row + (k % 3)]) / (size * size),
        0,
      ),
    );
    const { values, axes } = readPrincipal(square);
    const most: number = values.indexOf(Math.max(...values));
    out.set(parent, {
      strain: Math.sqrt(values[most]) - 1,
      cell,
      way: [axes[most], axes[3 + most], axes[6 + most]],
    });
  }
  return out;
}
