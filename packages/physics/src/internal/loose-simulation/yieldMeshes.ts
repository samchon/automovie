import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseStrained } from "./ILooseStrained";
import { deformCell } from "./deformCell";
import { readPrincipal } from "./readPrincipal";
import { strainFacet } from "./strainFacet";

/**
 * Let what is strained beyond its bound keep the rest of the strain.
 *
 * In a sheet each stretch and the shear yield by themselves. A volume yields along its principal directions, as far
 * as it changes its shape, and keeps its size.
 *
 * @param wear What stays of all strains so far.
 * @returns The same list when nothing yields.
 * @reference Müller and Gross, Interactive virtual materials, Graphics Interface 2004, section 4.3: the strain beyond a bound
 *   goes over into one that stays.
 * @reference Irving, Teran and Fedkiw, Invertible finite elements for robust simulation of large deformation, SCA 2004, section 7:
 *   the flow of a volume as a product along its principal directions.
 */
export function yieldMeshes(
  meshes: ILooseMeshes,
  shape: ILooseMeshShape,
  places: Float64Array,
  wear: Float64Array,
  gradients: readonly ((cell: number) => Float64Array)[],
): Float64Array {
  let out: Float64Array = wear;
  function write(at: number, values: ArrayLike<number>): void {
    if (out === wear) out = wear.slice();
    out.set(values, at);
  }
  for (const [number, { wear: from }] of meshes.sheets.entries()) {
    const { first, areas, slopes, sheet: { yields }, mesh: { cells } } = shape.sheets[number];
    if (yields === undefined) continue;
    let begin = 0;
    while (begin < areas.length && areas[begin] === 0) ++begin;
    if (begin === areas.length) continue;
    const own: Float64Array = wear.subarray(from, from + 3 * areas.length);
    const strain: ILooseStrained = {
      ways: new Float64Array(6), values: new Float64Array(3), moves: new Float64Array(0),
    };
    const points: number[] = [0, 0, 0];
    for (let cell: number = begin; cell < areas.length; ++cell) {
      if (areas[cell] === 0) continue;
      for (let corner: number = 0; corner < 3; ++corner)
        points[corner] = first + cells[3 * cell + corner]!;
      const { values } = strainFacet(
        places,
        slopes,
        own,
        cell,
        points,
        strain,
        "values",
      );
      // The next facet overwrites all three values, including on the no-yield path.
      let changed = false;
      for (let k = 0; k < 3; ++k) {
        const value = values[k]!;
        const beyond = Math.abs(value) > yields ? value - Math.sign(value) * yields : 0;
        if (beyond !== 0) changed = true;
        values[k] = own[3 * cell + k]! + beyond;
      }
      if (changed) write(from + 3 * cell, values);
    }
  }
  for (const [number, { wear: from }] of meshes.volumes.entries()) {
    const { first, sizes, volume: { yields }, mesh: { cells } } = shape.volumes[number];
    if (yields === undefined) continue;
    const own: Float64Array = wear.subarray(from, from + 9 * sizes.length);
    for (let cell: number = 0; cell < sizes.length; ++cell) {
      if (sizes[cell] <= 0) continue;
      const change: Float64Array = deformCell(
        places,
        gradients[number]!(cell),
        0,
        [0, 1, 2, 3].map((corner) => first + cells[4 * cell + corner]),
      );
      const square: Float64Array = Float64Array.from({ length: 9 }, (_, k) =>
        [0, 1, 2].reduce(
          (sum, row) => sum + change[3 * row + Math.floor(k / 3)] * change[3 * row + (k % 3)],
          0,
        ),
      );
      // No principal value differs from 1 by more than the size of what the square differs from the identity. So no
      // half logarithm is above `off / (2 (1 - off))`, and none is farther from their mean than four thirds of that.
      let sum: number = 0;
      for (let k: number = 0; k < 9; ++k) {
        const apart: number = square[k]! - (k % 4 === 0 ? 1 : 0);
        sum += apart * apart;
      }
      const off: number = Math.sqrt(sum);
      if (off < 1 && 2 * off < 3 * (1 - off) * yields) continue;
      const { values, axes } = readPrincipal(square, 0);
      // A flat tetrahedron has no stretch that could be shared out.
      if (values.some((value) => value <= 0)) continue;
      const logs: readonly number[] = values.map(
        (value) => AutoMovieGeometryMath.log(value) / 2,
      );
      const mean: number = (logs[0] + logs[1] + logs[2]) / 3;
      const most: number = Math.max(
        ...logs.map((value) => Math.abs(value - mean)),
      );
      if (most <= yields) continue;
      const kept: readonly number[] = logs.map((value) =>
        AutoMovieGeometryMath.exp((mean - value) * (1 - yields / most)),
      );
      const turned: Float64Array = Float64Array.from({ length: 9 }, (_, k) =>
        [0, 1, 2].reduce(
          (sum, axis) => sum + axes[3 * Math.floor(k / 3) + axis] * kept[axis] * axes[3 * (k % 3) + axis],
          0,
        ),
      );
      write(
        from + 9 * cell,
        Float64Array.from({ length: 9 }, (_, k) =>
          [0, 1, 2].reduce(
            (sum, axis) => sum + own[9 * cell + 3 * Math.floor(k / 3) + axis] * turned[3 * axis + (k % 3)],
            0,
          ),
        ),
      );
    }
  }
  return out;
}
