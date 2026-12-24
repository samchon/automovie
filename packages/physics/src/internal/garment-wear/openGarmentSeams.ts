import { AutoMovieGeometryPlanarIntersectionOperations } from "@automovie/geometry";
import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { IOpenGarment } from "./IOpenGarment";

const planarCross = AutoMovieGeometryPlanarIntersectionOperations.planarCross;

/**
 * Take the seams of a garment apart.
 *
 * An open garment has separate pieces and a list of stitches between their vertices.
 *
 * @param density Areal density in kg/m².
 * @reference Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/DISCRETE_SHELL.h`,
 *   `Add_Garment_3D`.
 */
export function openGarmentSeams(
  topology: IAutoMovieGarmentTopology,
  density: number,
): IOpenGarment {
  const { flat, indices, particles, plies } = topology;
  const masses: number[] = new Array<number>(flat.length).fill(0);
  for (let i: number = 0; i < indices.length; i += 3) {
    const corners: number[] = indices.slice(i, i + 3);
    const share: number = density * (plies ? corners.reduce((sum, draw) => sum + plies[draw]!, 0) / 3 : 1) *
      planarCross(flat[corners[0]!]!, flat[corners[1]!]!, flat[corners[2]!]!) / 6;
    for (const draw of corners) masses[draw]! += share;
  }
  const copies: number[][] = topology.masses.map(() => []);
  for (const [draw, particle] of particles.entries())
    copies[particle]!.push(draw);
  return {
    topology: {
      ...topology,
      masses,
      particles: flat.map((_, i) => i),
      seams: [],
      rims: [],
    },
    copies,
    stitches: copies.flatMap(([first, ...others]) =>
      others.map((other): [number, number] => [first!, other]),
    ),
  };
}
