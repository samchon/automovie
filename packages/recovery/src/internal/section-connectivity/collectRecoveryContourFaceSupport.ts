import type {
  IAutoMovieRecoveryContourFaceSupportCollection,
} from "@automovie/interface";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";

/** Collect broad original-face support for a sampled cut contour. */
export function collectRecoveryContourFaceSupport(
  points: IAutoMovieRecoveryContourFaceSupportCollection.IPoints,
  vertexFaces: ReadonlyMap<number, ReadonlySet<number>>,
  faceEdges: ReadonlyMap<number, ReadonlySet<number>>,
): Set<number> {
  const support: Set<number> = new Set();
  for (const point of points) {
    const incident: ReadonlySet<number> | undefined =
      point.a === point.b
        ? vertexFaces.get(point.a)
        : faceEdges.get(keyRecoveryMeshEdge(point.a, point.b));
    if (incident) for (const triangle of incident) support.add(triangle);
  }
  return support;
}
