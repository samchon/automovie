import type { IAutoMovieRigSolidMesh } from "@automovie/interface";

import { placeSurfaceCorners } from "./placeSurfaceCorners";
import { surfaceFault } from "./surfaceFault";

/**
 * Take from broken triangles all that is a surface.
 *
 * Triangles that name a corner which is not there are left out. A surface that states a
 * volume and has an open side is taken as an open one, since nobody can tell its inside.
 *
 * @returns The surface and its turned corners relative to the mesh origin, or `null` where no triangle has an area.
 */
export function mendSurface(
  solid: IAutoMovieRigSolidMesh,
): { readonly surface: IAutoMovieRigSolidMesh; readonly corners: Float64Array } | null {
  const count: number = Math.floor(solid.positions.length / 3);
  const kept: number[] = [];
  for (let at: number = 0; at + 2 < solid.indices.length; at += 3) {
    const a: number = solid.indices[at]!;
    const b: number = solid.indices[at + 1]!;
    const c: number = solid.indices[at + 2]!;
    if (Math.max(a, b, c) < count) kept.push(a, b, c);
  }
  const whole: IAutoMovieRigSolidMesh = {
    ...solid,
    positions: solid.positions.subarray(0, 3 * count),
    indices: Uint32Array.from(kept),
  };
  const corners: Float64Array = placeSurfaceCorners(whole);
  if (surfaceFault(whole, "positions", corners) === null)
    return { surface: whole, corners };
  const open: IAutoMovieRigSolidMesh = { ...whole, closed: false };
  return surfaceFault(open, "positions", corners) === null
    ? { surface: open, corners }
    : null;
}
