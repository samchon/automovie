import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { IOpenGarment } from "./IOpenGarment";
import { weighGarmentVertices } from "./weighGarmentVertices";

/**
 * Take the seams of a garment apart.
 *
 * An open garment has separate pieces and a list of stitches between their vertices.
 *
 * @param density Areal density in kg/m².
 * @reference [Codim-IPC](https://github.com/ipc-sim/Codim-IPC): separating garment
 *   panels with explicit vertex-pair stitches
 */
export function openGarmentSeams(
  topology: IAutoMovieGarmentTopology,
  density: number,
): IOpenGarment {
  const { flat, particles } = topology;
  const masses: readonly number[] = Array.from(weighGarmentVertices(topology), (area) => density * area);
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
