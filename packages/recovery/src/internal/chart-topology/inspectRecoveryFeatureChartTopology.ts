import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryRefusalCode,
  IAutoMovieRecoveryDirectedEdgeIncidence,
  IAutoMovieRecoveryObservedMeshTopology,
} from "../contracts";

import { classifyRecoveryVertexLink } from "../mesh-topology/classifyRecoveryVertexLink";
import { walkRecoveryBoundaryCycles } from "../mesh-topology/walkRecoveryBoundaryCycles";
import { walkRecoveryComponents } from "../mesh-topology/walkRecoveryComponents";
import type { IRecoveryChartFaceMeasurement } from "./IRecoveryChartFaceMeasurement";
import type { IRecoveryChartIncidence } from "./IRecoveryChartIncidence";
import { prepareRecoveryChartIncidence } from "./prepareRecoveryChartIncidence";

/**
 * Creates an observer of an oriented triangle surface: its edges, borders,
 * components and measured faces. Whatever is no surface calls `fail`.
 */
export function inspectRecoveryFeatureChartTopology(
  fail: (reason: string, code: AutoMovieRecoveryRefusalCode) => never,
): (
  vertices: readonly Readonly<AutoMovieVector3Tuple>[],
  triangles: readonly (readonly [number, number, number])[],
) => IAutoMovieRecoveryObservedMeshTopology {
  function analyze(
    vertices: readonly Readonly<AutoMovieVector3Tuple>[],
    triangles: readonly (readonly [number, number, number])[],
  ): IAutoMovieRecoveryObservedMeshTopology {
    const incident: number[][] = Array.from(vertices, (): number[] => []),
      vertexEdges: number[][] = Array.from(vertices, (): number[] => []);
    const adjacent: number[][] = Array.from(triangles, (): number[] => []);
    const areas: number[] = [],
      normals: Readonly<AutoMovieVector3Tuple>[] = [];
    const { edges, links }: IRecoveryChartIncidence =
      prepareRecoveryChartIncidence({
        vertices,
        triangles,
        fail,
        onFace: (
          face: number,
          triangle: readonly [number, number, number],
          { normal, length, areaMm2 }: IRecoveryChartFaceMeasurement,
        ): void => {
          areas.push(areaMm2);
          normals.push([
            normal[0] / length,
            normal[1] / length,
            normal[2] / length,
          ]);
          for (const vertex of triangle) incident[vertex]!.push(face);
        },
      });
    if (incident.some((rows: number[]): boolean => !rows.length))
      fail("unused vertices do not belong to a chart", "invalid-input");
    const next: Map<number, number> = new Map(),
      incoming: Set<number> = new Set();
    for (const [key, rows] of edges) {
      const row: IAutoMovieRecoveryDirectedEdgeIncidence = rows[0]!;
      vertexEdges[row.a]!.push(key);
      vertexEdges[row.b]!.push(key);
      const p: Readonly<AutoMovieVector3Tuple> = vertices[row.a]!,
        q: Readonly<AutoMovieVector3Tuple> = vertices[row.b]!,
        length: number = AutoMovieGeometryMath.hypot(
          q[0] - p[0],
          q[1] - p[1],
          q[2] - p[2],
        );
      if (length <= 0) fail("an edge length is collapsed", "collapsed");
      if (rows.length === 1) {
        if (next.has(row.a) || incoming.has(row.b))
          fail("boundary arcs branch at one occurrence", "not-manifold");
        next.set(row.a, row.b);
        incoming.add(row.b);
      } else if (
        rows.length !== 2 ||
        row.a !== rows[1]!.b ||
        row.b !== rows[1]!.a
      )
        fail(
          "edge incidence is nonmanifold or winding is incoherent",
          "not-manifold",
        );
      else {
        adjacent[row.face]!.push(rows[1]!.face);
        adjacent[rows[1]!.face]!.push(row.face);
      }
    }
    for (let id: number = 0; id < vertices.length; id++) {
      const border: boolean = next.has(id);
      if (
        border !== incoming.has(id) ||
        classifyRecoveryVertexLink(links[id]!).kind !== (border ? "path" : "circle")
      )
        fail(
          "a vertex link is not a boundary path or interior circle",
          "not-manifold",
        );
    }
    const cycles: number[][] | null = walkRecoveryBoundaryCycles(next);
    if (cycles === null)
      return fail(
        "boundary traversal does not form disjoint cycles",
        "not-manifold",
      );
    if (cycles.some((cycle: number[]): boolean => cycle.length < 3))
      fail("a boundary cycle has fewer than three occurrences", "not-manifold");
    const components: number[][] = walkRecoveryComponents(
      adjacent.keys(),
      (face: number): number[] => adjacent[face]!,
    );
    const faceComponent: Int32Array = new Int32Array(triangles.length);
    components.forEach((faces: number[], id: number): void => {
      for (const face of faces) faceComponent[face] = id;
    });
    return {
      edges,
      vertexEdges,
      incident,
      components,
      faceComponent,
      cycles,
      areas,
      normals,
    };
  }

  return analyze;
}
