import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseStrain } from "./ILooseStrain";
import type { ILooseSweep } from "./ILooseSweep";
import { deformCell } from "./deformCell";
import { keepSlopes } from "./keepSlopes";
import { readThreadMatter } from "./readThreadMatter";
import { strainFacet } from "./strainFacet";

/**
 * Measure how far a small step leaves some point from where the matter between it and what holds it would have it, metres.
 *
 * Each cell was solved once, and those behind it changed it again. What each of them misses against its own force adds up
 * along the way to what holds the point.
 *
 * @param wear What stays of all strains.
 */
export function missMeshes(
  meshes: ILooseMeshes,
  shape: ILooseMeshShape,
  orders: readonly ILooseMeshOrder[],
  { places, before, length }: ILooseSweep,
  wear: Float64Array,
  { strains, sizes: solved }: ISolved,
): number {
  let most: number = 0;
  for (const [number, sheet] of meshes.sheets.entries()) {
    const own = shape.sheets[number];
    const { first, count, areas, slopes, threads, mesh: { cells } } = own;
    const stays: Float64Array = wear.subarray(
      sheet.wear,
      sheet.wear + 3 * areas.length,
    );
    /** Share by which each stress runs ahead of its strain. */
    const lags: Float64Array = Float64Array.from(
      { length: 3 * areas.length },
      (_, k) => sheet.fabrics[Math.floor(k / 3)].retardation / length,
    );
    const misses: Float64Array = new Float64Array(3 * areas.length);
    /** Strain for each force that was solved, or `null` for none. */
    const wanted: Float64Array = new Float64Array(3 * areas.length).fill(NaN);
    for (let cell: number = 0; cell < areas.length; ++cell) {
      const { contraction, stretch, across, shear } = sheet.fabrics[cell];
      if (areas[cell] === 0) continue;
      const [u, v, w] = strains[number].cells.subarray(3 * cell, 3 * cell + 3);
      if (contraction !== null) {
        const give: number = stretch === null ? 0 : 1 / (stretch * areas[cell]);
        wanted.set(
          [
            give * (u - contraction * v),
            give * (v - contraction * u),
            shear === null ? 0 : w / (shear * areas[cell]),
          ],
          3 * cell,
        );
      } else if (shear !== 0)
        wanted[3 * cell +
        2] = shear === null ? 0 : w / (shear * areas[cell]);
      if (contraction === null)
        for (
        const [k, stiff] of
        [stretch, across].entries()
      )
        if (
        own.single[k].includes(cell)
      )
        wanted[3 * cell +
        k] = stiff === null ? 0 : [u, v][k] / (stiff * areas[cell]);
    }
    for (const [index, thread] of threads.entries()) {
      const { gives, retardations } = readThreadMatter(
        sheet,
        own,
        thread,
        stays,
      );
      for (const [edge, beside] of thread.facets.entries())
        for (const cell of beside) {
          if (sheet.fabrics[cell].contraction !== null) continue;
          const row: number = 3 * cell + Number(thread.across);
          wanted[row] = gives[edge] * strains[number].threads[index][edge];
          lags[row] = retardations[edge] / length;
        }
    }
    for (let cell: number = 0; cell < areas.length; ++cell) {
      if (areas[cell] === 0) continue;
      const corners: readonly number[] = [0, 1, 2].map(
        (corner) => first + cells[3 * cell + corner],
      );
      const now: Float64Array = strainFacet(
        places,
        slopes,
        stays,
        cell,
        corners,
      ).values;
      const own: Float64Array = lags.subarray(3 * cell, 3 * cell + 3);
      const old: Float64Array = own.some((lag) => lag > 0)
        ? strainFacet(before, slopes, stays, cell, corners).values
        : now;
      for (let k: number = 0; k < 3; ++k)
        if (
        !Number.isNaN(wanted[3 * cell + k])
      )
        misses[3 * cell + k] =
          now[k] - (wanted[3 * cell + k] + own[k] * old[k]) / (1 + own[k]);
    }
    const far: Float64Array = new Float64Array(count);
    for (const { cell, point, parent } of orders[sheet.matter].branches) {
      far[point] = far[parent];
      if (areas[cell] === 0) continue;
      const [, , a, c, b, d] = slopes.subarray(6 * cell, 6 * cell + 6);
      const flat: number = a * d - b * c;
      /** Where a corner lies along both threads, from the first corner on. */
      const lies: readonly (readonly [number, number])[] = [
        [0, 0],
        [d / flat, -b / flat],
        [-c / flat, a / flat],
      ];
      const [from, to]: readonly (readonly [number, number])[] = [parent, point].map(
        (one) => lies[[0, 1, 2].find((corner) => cells[3 * cell + corner] === one)!],
      );
      const [u, v]: [number, number] = [to[0] - from[0], to[1] - from[1]];
      far[point] +=
        (misses[3 *
        cell] * u * u +
        misses[3 * cell +
        1] * v * v +
        misses[3 * cell +
        2] * u * v) / Math.sqrt(u * u + v * v);
      most = Math.max(most, Math.abs(far[point]));
    }
  }
  for (const [number, { matter, wear: from }] of meshes.volumes.entries()) {
    const { first, count, sizes, slopes, volume: { stiffness, contraction, retardation }, mesh: { cells } } = shape.volumes[number];
    const stays: Float64Array = wear.subarray(from, from + 9 * sizes.length);
    const lag: number = (retardation ?? 0) / length;
    const [rigidity, open]: [number, number] = [
      stiffness / (2 * (1 + contraction)),
      1 - 2 * contraction,
    ];
    const far: Float64Array = new Float64Array(count);
    for (const { cell, point, parent } of orders[matter].branches) {
      far[point] = far[parent];
      if (!(sizes[cell] > 0)) continue;
      const corners: readonly number[] = [0, 1, 2, 3].map(
        (corner) => first + cells[4 * cell + corner],
      );
      const [now, old]: readonly number[] = [places, before].map(
        (all) => sizeOf(deformCell(all, keepSlopes(slopes, stays, cell), 0, corners)) - 1 - open,
      );
      const miss: number = now -
        ((open *
        solved[number][cell]) / (rigidity *
        sizes[cell]) +
        lag * old) / (1 +
        lag);
      const long: number = Math.sqrt(
        [0, 1, 2].reduce(
          (sum, axis) => sum + (places[3 * (first + point) + axis] - places[3 * (first + parent) + axis]) ** 2,
          0,
        ),
      );
      far[point] += (miss / 3) * long;
      most = Math.max(most, Math.abs(far[point]));
    }
  }
  return most;
}

/** What a small step solved. */
interface ISolved {
  /** The strains of each sheet as they were solved. */
  readonly strains: readonly ILooseStrain[];

  /** What each tetrahedron of each volume gave for its size. */
  readonly sizes: readonly Float64Array[];
}

function sizeOf(f: Float64Array): number {
  return f[0] * (f[4] * f[8] -
    f[5] * f[7]) +
    f[1] * (f[5] * f[6] -
    f[3] * f[8]) +
    f[2] * (f[3] * f[7] -
    f[4] * f[6]);
}
