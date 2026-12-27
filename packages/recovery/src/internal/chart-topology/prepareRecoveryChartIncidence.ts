import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryRefusalCode,
  IAutoMovieRecoveryDirectedEdgeIncidence,
} from "../contracts";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { linkRecoveryTriangle } from "../mesh-topology/linkRecoveryTriangle";
import type { IRecoveryChartFaceMeasurement } from "./IRecoveryChartFaceMeasurement";
import type { IRecoveryChartIncidence } from "./IRecoveryChartIncidence";
import { measureRecoveryChartFace } from "./measureRecoveryChartFace";

/**
 * Build oriented edge incidence and per-vertex links once in source order.
 * The caller keeps its own face measurements, boundary and component policy.
 */
export function prepareRecoveryChartIncidence(
  input: IRecoveryChartIncidenceInput,
): IRecoveryChartIncidence {
  const edges: Map<number, IAutoMovieRecoveryDirectedEdgeIncidence[]> =
    new Map();
  const links: Map<number, Set<number>>[] = Array.from(
    input.vertices,
    (): Map<number, Set<number>> => new Map(),
  );
  for (const [face, triangle] of input.triangles.entries()) {
    const measurement: IRecoveryChartFaceMeasurement =
      measureRecoveryChartFace(input.vertices, triangle, input.fail);
    if (
      linkRecoveryTriangle(
        (vertex: number): Map<number, Set<number>> => links[vertex]!,
        triangle,
      )
    )
      input.fail("duplicate triangles are unsupported", "not-manifold");
    input.onFace(face, triangle, measurement);
    for (let corner: number = 0; corner < 3; corner++) {
      const a: number = triangle[corner]!,
        b: number = triangle[(corner + 1) % 3]!;
      const key: number = keyRecoveryMeshEdge(a, b);
      const incidences: IAutoMovieRecoveryDirectedEdgeIncidence[] =
        edges.get(key) ?? [];
      incidences.push({ a, b, face });
      edges.set(key, incidences);
    }
  }
  return { edges, links };
}

interface IRecoveryChartIncidenceInput {
  vertices: readonly Readonly<AutoMovieVector3Tuple>[];
  triangles: readonly (readonly [number, number, number])[];
  fail: (reason: string, code: AutoMovieRecoveryRefusalCode) => never;
  onFace: (
    face: number,
    triangle: readonly [number, number, number],
    geometry: IRecoveryChartFaceMeasurement,
  ) => void;
}
