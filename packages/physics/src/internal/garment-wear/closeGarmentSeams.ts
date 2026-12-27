import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import { weighGarmentVertices } from "./weighGarmentVertices";

/**
 * Join the copies of each sewn vertex at their centre of mass, whatever the order of the seams.
 *
 * @param positions World `XYZ` triples per draw vertex.
 * @param weights Mass per draw vertex up to a common factor. Areas suffice for uniform cloth.
 * @returns World `XYZ` triples per sewn particle.
 */
export function closeGarmentSeams(
  topology: Pick<IAutoMovieGarmentTopology, "particles" | "masses" | "flat" | "indices" | "plies">,
  positions: ArrayLike<number>,
  weights: ArrayLike<number> = weighGarmentVertices(topology),
): Float64Array {
  const { particles, masses } = topology;
  const sums: Float64Array = new Float64Array(masses.length);
  const joined: Float64Array = new Float64Array(3 * masses.length);
  for (const [draw, particle] of particles.entries()) {
    const weight: number = weights[draw]!;
    // The mean goes on from copy to copy, so that one which stands alone keeps its place to the bit.
    const share: number = weight / (sums[particle]! +=
      weight) ||
      (sums[particle] ? 0 : 1);
    for (let axis: number = 0; axis < 3; ++axis) {
      const at: number = 3 * particle + axis;
      joined[at]! += share * (positions[3 * draw + axis]! - joined[at]!);
    }
  }
  return joined;
}
