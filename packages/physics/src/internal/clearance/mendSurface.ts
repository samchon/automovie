import type { IAutoMovieRigSolidMesh } from "@automovie/interface";

import { placeSurfaceCorners } from "./placeSurfaceCorners";
import { surfaceFault } from "./surfaceFault";

/**
 * Take from broken triangles all that is a surface.
 *
 * Triangles that name a corner which is not there are left out. A surface that states a
 * volume and has an open side is taken as an open one, since nobody can tell its inside.
 *
 * @returns The surface with its corners in the frame of the link, or `null` where no triangle has an area.
 */
export function mendSurface(
  solid: IAutoMovieRigSolidMesh,
): { readonly surface: IAutoMovieRigSolidMesh; readonly corners: Float64Array } | null {
  const count: number = Math.floor(solid.positions.length / 3);
  const finiteCorner = (corner: number): boolean => {
    if (corner >= count) return false;
    const x: number = solid.positions[3 * corner]!;
    const y: number = solid.positions[3 * corner + 1]!;
    const z: number = solid.positions[3 * corner + 2]!;
    return Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z);
  };
  const kept: number[] = [];
  for (let at: number = 0; at + 2 < solid.indices.length; at += 3) {
    const c0: number = solid.indices[at]!;
    const c1: number = solid.indices[at + 1]!;
    const c2: number = solid.indices[at + 2]!;
    if (finiteCorner(c0) && finiteCorner(c1) && finiteCorner(c2))
      kept.push(c0, c1, c2);
  }
  let cleanPositions: Float64Array = solid.positions;
  if (solid.positions.length !== 3 * count)
    cleanPositions = Float64Array.from(solid.positions.subarray(0, 3 * count));
  for (let at: number = 0; at < cleanPositions.length; ++at) {
    const coordinate: number = cleanPositions[at]!;
    if (!Number.isFinite(coordinate)) {
      if (cleanPositions === solid.positions)
        cleanPositions = Float64Array.from(solid.positions);
      cleanPositions[at] = 0;
    }
  }
  const whole: IAutoMovieRigSolidMesh = {
    ...solid,
    positions: cleanPositions,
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
