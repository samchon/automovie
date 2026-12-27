import type {
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

import type { IOpenGarment } from "./IOpenGarment";
import { weighGarmentVertices } from "./weighGarmentVertices";

/**
 * Take the seams of a garment apart.
 *
 * An open garment has separate pieces and a list of stitches between their vertices.
 *
 * @param density Areal density in kg/m² for pieces without their own cloth.
 * @reference [Codim-IPC](https://github.com/ipc-sim/Codim-IPC): separating garment
 *   panels with explicit vertex-pair stitches
 */
export function openGarmentSeams(
  topology: IAutoMovieGarmentTopology,
  density: number,
  pattern: IAutoMovieGarmentPattern,
): IOpenGarment {
  const { flat, particles, panels } = topology;
  const areas: Float64Array = weighGarmentVertices(topology);
  const own: Map<string, number> = new Map();
  for (const panel of pattern.panels)
    if (panel.fabric && panel.fabric.density !== density)
      own.set(panel.id, panel.fabric.density);
  const masses: readonly number[] = Array.from(
    areas,
    (area, draw) => (own.get(panels[draw]!) ?? density) * area,
  );
  const copies: number[][] = topology.masses.map(() => []);
  for (const [draw, particle] of particles.entries())
    copies[particle]!.push(draw);
  return {
    // For uniform cloth the common density cancels before rounding the mean.
    weights: own.size ? masses : areas,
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
