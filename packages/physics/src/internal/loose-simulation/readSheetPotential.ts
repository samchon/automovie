import type { ILooseCase } from "./ILooseCase";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseStrained } from "./ILooseStrained";
import { createStrained } from "./createStrained";
import { foldMoves } from "./foldMoves";
import { readFoldOpening } from "./readFoldOpening";
import { strainFacet } from "./strainFacet";

/**
 * Potential in joules and its gradient in newtons for one elastic sheet.
 *
 * Each face contributes its own area to both yarn energies, including
 * where two faces share a yarn. The moments use the same three curvature
 * rows and double mixed term as bendSheet. No rate term acts at rest.
 *
 * @reference [Baraff and Witkin](https://www.cs.cmu.edu/~baraff/papers/sig98.pdf)
 *   sections 4.2 and 4.3, energy gradients of stretch and shear.
 */
export function readSheetPotential(
  one: ILooseCase,
  sheet: ILooseSheet,
  places: Float64Array,
  wear: Float64Array,
  gradient: Float64Array,
): number {
  const { masses, props: { gravity }, rest } = one;
  const { areas, mesh: { cells }, slopes, folds, curvatures } = sheet;
  const { fabrics } = one.meshes!.sheets[0]!;
  const strain: ILooseStrained = createStrained();
  const angles: Float64Array = new Float64Array(folds.length);
  const derivatives: Float64Array = new Float64Array(12 * folds.length);
  const moments: Float64Array = new Float64Array(folds.length);
  let energy: number = 0;
  for (let p: number = 0; p < masses.length; ++p) {
    const at: number = 3 * p;
    gradient[at] = -masses[p]! * gravity.x;
    gradient[at + 1] = -masses[p]! * gravity.y;
    gradient[at + 2] = -masses[p]! * gravity.z;
    for (let k: number = at; k < at + 3; ++k)
      energy += gradient[k]! * (places[k]! - rest[k]!);
  }
  for (const [index, { points, angle }] of folds.entries()) {
    const turns: Float64Array = derivatives.subarray(
      12 * index,
      12 * index + 12,
    );
    angles[index] = readFoldOpening(foldMoves(places, ...points, turns), angle);
  }
  for (let cell: number = 0; cell < areas.length; ++cell) {
    const area: number = areas[cell]!;
    const points: Uint32Array = cells.subarray(3 * cell, 3 * cell + 3);
    const { values, moves } = strainFacet(
      places,
      slopes,
      wear,
      cell,
      points,
      strain,
    );
    const { stretch, across, shear, bend } = fabrics[cell]!;
    const u: number = area * stretch! * values[0]!;
    const v: number = area * across! * values[1]!;
    const w: number = area * shear! * values[2]!;
    energy += (u * values[0]! + v * values[1]! + w * values[2]!) / 2;
    for (let i: number = 0; i < 9; ++i)
      gradient[3 * points[Math.floor(i / 3)]! + i % 3]! +=
        u * moves[i]! + v * moves[i + 9]! + w * moves[i + 18]!;
    let a: number = 0;
    let b: number = 0;
    let c: number = 0;
    for (const { fold, xx, xy, yy } of curvatures[cell]!) {
      a += xx * angles[fold]!;
      b += xy * angles[fold]!;
      c += yy * angles[fold]!;
    }
    energy += area * bend * (a * a + 2 * b * b + c * c) / 2;
    for (const { fold, xx, xy, yy } of curvatures[cell]!)
      moments[fold]! += area * bend * (a * xx + 2 * b * xy + c * yy);
  }
  for (const [index, { points }] of folds.entries())
    for (let i: number = 0; i < 12; ++i)
      gradient[3 * points[Math.floor(i / 3)]! +
        i % 3]! +=
        moments[index]! * derivatives[12 * index +
        i]!;
  return energy;
}
