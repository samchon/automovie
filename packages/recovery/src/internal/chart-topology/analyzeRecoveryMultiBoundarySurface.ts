import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryRefusalCode,
  IAutoMovieRecoveryDirectedEdgeIncidence,
  IAutoMovieRecoveryMultiBoundarySurfaceAnalysis,
  IAutoMovieRecoveryObservedMeshTopology,
} from "../contracts";

import { inspectRecoveryFeatureChartTopology } from "./inspectRecoveryFeatureChartTopology";

/** Measures one connected surface with complete boundary cycles. */
export function analyzeRecoveryMultiBoundarySurface(
  vertices: readonly Readonly<AutoMovieVector3Tuple>[],
  triangles: readonly (readonly [number, number, number])[],
  fail: (reason: string, code: AutoMovieRecoveryRefusalCode) => never,
): IAutoMovieRecoveryMultiBoundarySurfaceAnalysis.IResult {
  const { edges, incident, cycles, components, areas }: IAutoMovieRecoveryObservedMeshTopology =
    inspectRecoveryFeatureChartTopology(fail)(vertices, triangles);
  if (components.length !== 1)
    fail("faces are not one edge-connected surface", "not-connected");
  const adjacency: Map<number, number>[] = Array.from(
    vertices,
    (): Map<number, number> => new Map(),
  );
  for (const rows of edges.values()) {
    const { a, b }: IAutoMovieRecoveryDirectedEdgeIncidence = rows[0]!;
    const p: Readonly<AutoMovieVector3Tuple> = vertices[a]!,
      q: Readonly<AutoMovieVector3Tuple> = vertices[b]!,
      length: number = AutoMovieGeometryMath.hypot(
        q[0] - p[0],
        q[1] - p[1],
        q[2] - p[2],
      );
    adjacency[a]!.set(b, length);
    adjacency[b]!.set(a, length);
  }
  return {
    edges,
    adjacency,
    incident,
    cycles,
    areaMm2: areas.reduce((sum: number, area: number): number => sum + area, 0),
  };
}
