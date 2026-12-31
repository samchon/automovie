import type { IAutoMovieRigLoose } from "@automovie/interface";

import { upperHalf } from "./upperHalf";

/**
 * Extract the undeformed cell topology and half-thickness radius of a loose part
 * for swept-ball clearance queries, or `null` for articulated joint chains that
 * carry no point mesh of their own.
 */
export function readLooseSweepCells(
  loose: IAutoMovieRigLoose,
): {
  readonly corners: 2 | 3 | 4;
  readonly cells: Uint32Array;
  readonly radius: number;
} | null {
  if (loose.type === "joints") return null;
  if (loose.rest.length % 3 !== 0)
    throw new RangeError("A swept loose part needs three coordinates per rest point.");
  if (loose.type === "sheet")
    return { corners: 3, cells: loose.triangles, radius: upperHalf(loose.thickness) };
  if (loose.type === "volume")
    return { corners: 4, cells: loose.tetrahedra, radius: 0 };
  const count: number = loose.rest.length / 3;
  const segments: number = count < 2 ? 0 : loose.closed ? count : count - 1;
  const cells: Uint32Array = new Uint32Array(2 * segments);
  for (let i: number = 0; i < segments; ++i) {
    cells[2 * i] = i;
    cells[2 * i + 1] = i + 1 === count ? 0 : i + 1;
  }
  return {
    corners: 2,
    cells,
    radius: loose.radius,
  };
}
