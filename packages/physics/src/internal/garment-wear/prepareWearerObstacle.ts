import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieResolvedPhysicalVertices,
} from "@automovie/interface";

import type { IGarmentObstacle } from "./IGarmentObstacle";

/** Join declared seam copies once for the distance and offset surfaces. */
export function prepareWearerObstacle(
  { positions, indices, physicalVertices }: IAutoMovieGarmentWearer,
  clearance: number,
): IGarmentObstacle {
  const surface: IGarmentObstacle = {
    positions,
    indices,
    clearance,
    incidence: "indices",
  };
  if (!physicalVertices) return surface;
  const physical: IAutoMovieResolvedPhysicalVertices = AutoMovieGeometryMath.resolveMeshPhysicalVertices(
    {
      positions: positions instanceof Float32Array || Array.isArray(positions)
        ? positions
        : Array.from(positions),
      physicalVertices,
    },
  );
  // A wearer keeps every unlabelled row independent even where the
  // general mesh partition groups such rows by position.
  const first: Uint32Array = new Uint32Array(physical.labels.length);
  for (let i: number = physical.vertices.length - 1; i >= 0; --i)
    first[physical.vertices[i]!] = i;
  return {
    ...surface,
    indices: Uint32Array.from(indices, (row) =>
      physicalVertices.vertices[row] === null
        ? row
        : first[physical.vertices[row]!]!,
    ),
  };
}
