import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentCut } from "@automovie/interface";

import { assure } from "../staging/assure";

/** Metres of cloth in the loop that a garment closes: along an opening that is sewn round, or between both sides of a closure. */
export function loopOfGarment({ topology, closures }: IAutoMovieGarmentCut, { type, id }: { readonly type: "opening" | "closure"; readonly id: string }): number {
  assure(topology !== null, "the pieces are not sewn");
  if (type === "closure") {
    const closure = closures.find((one) => one.id === id);
    assure(closure !== undefined, `no closure ${id}`);
    return AutoMovieGeometryMath.hypot(closure.right.point.x - closure.left.point.x, closure.right.point.y - closure.left.point.y);
  }
  const { flat, particles, indices, rims } = topology;
  // Two particles of one face lie as far apart as its flat piece says.
  const lengths: Map<string, number> = new Map();
  for (let corner: number = 0; corner < indices.length; ++corner) {
    const [a, b] = [indices[corner]!, indices[corner % 3 === 2 ? corner - 2 : corner + 1]!];
    const length: number = AutoMovieGeometryMath.hypot(flat[b]!.x - flat[a]!.x, flat[b]!.y - flat[a]!.y);
    lengths.set(`${particles[a]}:${particles[b]}`, length).set(`${particles[b]}:${particles[a]}`, length);
  }
  const rim = rims.find(({ names }) => names.every((name) => name === id));
  assure(rim !== undefined, `no whole opening ${id}`);
  return rim.particles.reduce((sum, particle, index) => sum + lengths.get(`${particle}:${rim.particles[(index + 1) % rim.particles.length]}`)!, 0);
}
