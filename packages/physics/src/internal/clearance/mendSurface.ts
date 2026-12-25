import type { IAutoMovieRigSolidMesh } from "@automovie/interface";

import { surfaceFault } from "./surfaceFault";

/**
 * Take from broken triangles all that is a surface.
 *
 * Triangles that name a corner which is not there are left out. A surface that states a
 * volume and has an open side is taken as an open one, since nobody can tell its inside.
 *
 * @returns `null` where no triangle has an area.
 */
export function mendSurface(
  solid: IAutoMovieRigSolidMesh,
): IAutoMovieRigSolidMesh | null {
  const count: number = solid.positions.length / 3;
  const kept: number[] = [];
  for (let at: number = 0; at + 2 < solid.indices.length; at += 3) {
    const triangle: Uint32Array = solid.indices.subarray(at, at + 3);
    if (triangle.every((corner) => corner < count)) kept.push(...triangle);
  }
  const whole: IAutoMovieRigSolidMesh = {
    ...solid,
    indices: Uint32Array.from(kept),
  };
  if (surfaceFault(whole) === null) return whole;
  const open: IAutoMovieRigSolidMesh = { ...whole, closed: false };
  return surfaceFault(open) === null ? open : null;
}
