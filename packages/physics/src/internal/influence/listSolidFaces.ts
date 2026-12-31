import { AutoMovieGeometryConvexHullOperations } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShapeHull,
  IAutoMovieRigSolidMesh,
} from "@automovie/interface";

import type { ISolidFaces } from "./ISolidFaces";

/** List the triangles of a mesh or a hull in its own axes. */
export function listSolidFaces(
  solid: IAutoMovieRigSolidMesh | IAutoMoviePhysicalShapeHull,
): ISolidFaces {
  if (solid.kind === "mesh")
    return { positions: solid.positions, indices: solid.indices };
  return {
    positions: AutoMovieGeometryConvexHullOperations.readPhysicalShapeHull(solid).faces.flatMap(({ loop }) =>
      loop.slice(2).flatMap((corner, index) =>
        [loop[0], loop[index + 1], corner].flatMap(({ x, y, z }) => [x, y, z]),
      ),
    ),
  };
}
