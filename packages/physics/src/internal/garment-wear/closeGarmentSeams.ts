import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";
import type { IAutoMovieGarmentTopology } from "@automovie/interface";

const createDisjointSet = AutoMovieGeometryDisjointSetOperations.createDisjointSet;
const findDisjointSet = AutoMovieGeometryDisjointSetOperations.findDisjointSet;
const joinDisjointSet = AutoMovieGeometryDisjointSetOperations.joinDisjointSet;

/**
 * Join the copies of each sewn vertex, stitch by stitch.
 *
 * Walk the stitches in their order and put the two vertices of each pair at their
 * mean, each being either a piece's own vertex or what
 * earlier stitches have joined. The last piece to join a corner therefore weighs
 * as much as all the others. A pair that is one vertex already stays.
 *
 * @param positions World `XYZ` triples per draw vertex.
 * @returns World `XYZ` triples per sewn particle.
 * @reference GarmentCode d449629979 (MIT), `pygarment/meshgen/boxmeshgen.py`,
 *   `_stitch_vertices`.
 */
export function closeGarmentSeams(
  { seams, particles, masses }: Pick<IAutoMovieGarmentTopology, "seams" | "particles" | "masses">,
  positions: ArrayLike<number>,
): Float64Array {
  const parent: number[] = createDisjointSet(particles.length);
  const vertices: Float64Array = Float64Array.from(positions);
  for (const seam of seams)
    for (const [i, draw] of seam.a.entries()) {
      const a: number = findDisjointSet(parent, draw);
      const b: number = findDisjointSet(parent, seam.b[i]!);
      if (a === b) continue;
      joinDisjointSet(parent, a, b);
      const root: number = findDisjointSet(parent, a);
      for (let k: number = 0; k < 3; ++k)
        vertices[3 * root +
          k] =
          (vertices[3 * a +
          k]! +
          vertices[3 * b +
          k]!) / 2;
    }
  const joined: Float64Array = new Float64Array(3 * masses.length);
  for (const [draw, particle] of particles.entries()) {
    const root: number = 3 * findDisjointSet(parent, draw);
    joined.set(vertices.subarray(root, root + 3), 3 * particle);
  }
  return joined;
}
