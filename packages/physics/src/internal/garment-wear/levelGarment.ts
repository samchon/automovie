import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type { IAutoMovieGarmentCut, IAutoMovieGarmentTopology } from "@automovie/interface";

import type { IGarmentLevel } from "./IGarmentLevel";

/**
 * List the particles the support holds, each with its height.
 *
 * The vertices of a waist stay at the waist's level and are free to slide along
 * it. A held band hangs below its rim by its flat distance.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode):
 *   labelling garment rim particles for support height holds
 */
export function levelGarment(
  cut: Pick<IAutoMovieGarmentCut, "holds" | "pattern">,
  topology: IAutoMovieGarmentTopology,
  level: number,
): IGarmentLevel[] {
  return AutoMovieGeometryGarment.heldParticles(cut, topology).map(({ particle, below }) =>
    ({ particle, height: level - below }));
}
