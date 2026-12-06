import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryFeatureChartCuts,
  IAutoMovieRecoveryFeatureChartCutsSeams,
  IAutoMovieRecoveryIndexedCrease,
  IAutoMovieRecoveryObservedMeshTopology,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { extractRecoveryFeatureChartSeams } from "./extractRecoveryFeatureChartSeams";
import { inspectRecoveryFeatureChartTopology } from "./inspectRecoveryFeatureChartTopology";

describe("extractRecoveryFeatureChartSeams", (): void => {
  function fail(reason: string): never {
    throw new Error(reason);
  }
  function edge(a: number, b: number): string {
    return a < b ? `${a}:${b}` : `${b}:${a}`;
  }
  function lex(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const inspect = inspectRecoveryFeatureChartTopology(fail, edge);
  /**
   * A 2 x 1 mm strip whose interior crease 1-4 runs between its two long
   * boundaries. Cutting it gives vertex 1 a second fan, 6, and vertex 4 a
   * second fan, 7, on the right square's side.
   */
  const vertices: AutoMovieVector3Tuple[] = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0]];
  const triangles: [number, number, number][] = [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]];
  const cutVertices: AutoMovieVector3Tuple[] = [...vertices, [1, 0, 0], [1, 1, 0]];
  const cutTriangles: [number, number, number][] = [[0, 1, 4], [0, 4, 3], [6, 2, 5], [6, 5, 7]];
  const crease: IAutoMovieRecoveryIndexedCrease = { a: 1, b: 4, sourceEdge: "e14", sourceFaces: [10, 13], angleDegrees: 90 };
  /** Each source vertex's cut fan per incident face. */
  const remap: Map<number, number>[] = [
    new Map([[0, 0], [1, 0]]),
    new Map([[0, 1], [2, 6], [3, 6]]),
    new Map([[2, 2]]),
    new Map([[1, 3]]),
    new Map([[0, 4], [1, 4], [3, 7]]),
    new Map([[2, 5], [3, 5]]),
  ];
  const left: IAutoMovieRecoveryFeatureChartCuts.IResult["charts"][number] = {
    id: "feature-chart.0",
    verticesMm: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]],
    triangles: [[0, 1, 3], [0, 3, 2]],
    physicalKeys: ["p0", "p1", "p3", "p4"],
    occurrenceKeys: ["o0", "o1", "o3", "o4"],
    triangleSourceFaces: [10, 11],
    cycles: [[0, 1, 3, 2]],
  };
  const right: IAutoMovieRecoveryFeatureChartCuts.IResult["charts"][number] = {
    id: "feature-chart.1",
    verticesMm: [[2, 0, 0], [2, 1, 0], [1, 0, 0], [1, 1, 0]],
    triangles: [[2, 0, 1], [2, 1, 3]],
    physicalKeys: ["p2", "p5", "p1", "p4"],
    occurrenceKeys: ["o2", "o5", "f1", "f4"],
    triangleSourceFaces: [12, 13],
    cycles: [[2, 0, 1, 3]],
  };
  function context(
    overrides: Partial<IAutoMovieRecoveryFeatureChartCutsSeams.IContext> = {},
  ): IAutoMovieRecoveryFeatureChartCutsSeams.IContext {
    const subdivided: IAutoMovieRecoveryObservedMeshTopology = inspect(vertices, triangles);
    return {
      subdivided,
      expanded: new Map([["1:4", crease]]),
      physical: ["p0", "p1", "p2", "p3", "p4", "p5"],
      occurrences: ["o0", "o1", "o2", "o3", "o4", "o5"],
      remap,
      actual: inspect(cutVertices, cutTriangles),
      localOf: new Map([[0, 0], [1, 1], [3, 2], [4, 3], [2, 0], [5, 1], [6, 2], [7, 3]]),
      chartOf: new Map([[0, 0], [1, 0], [3, 0], [4, 0], [2, 1], [5, 1], [6, 1], [7, 1]]),
      charts: [left, right],
      triangles,
      insertions: [],
      diagnostics: [],
      observationDisplacementUpperMm: 0,
      ...overrides,
    };
  }

  test("runs one open crease arc between boundary junctions with one bank in each chart", (): void => {
    const result = extractRecoveryFeatureChartSeams(context(), fail, edge, lex);
    // The forward bank follows face 0's 1 -> 4 incident; the backward bank face 3's 4 -> 1 incident.
    assert.deepEqual(result.seams, [
      {
        id: "feature-arc.0",
        kind: "crease",
        closed: false,
        physicalPath: ["p1", "p4"],
        banks: [
          { chart: 0, path: [1, 3] },
          { chart: 1, path: [2, 3] },
        ],
      },
    ]);
    assert.deepEqual([result.charts, result.insertions, result.observationDisplacementUpperMm], [[left, right], [], 0]);
    assert.equal(result.diagnostics.length, 1);
  });

  test("refuses an uncut bank, a bank split across charts and incomplete triangle ownership", (): void => {
    // Without the cut both banks map onto one two-sided edge.
    const identity: Map<number, number>[] = triangles.reduce(
      (rows: Map<number, number>[], t: [number, number, number], face: number): Map<number, number>[] => {
        for (const id of t) rows[id].set(face, id);
        return rows;
      },
      vertices.map((): Map<number, number> => new Map()),
    );
    assert.throws(
      () => extractRecoveryFeatureChartSeams(context({ remap: identity, actual: inspect(vertices, triangles) }), fail, edge, lex),
      /^Error: a feature bank disagrees with actual coherent boundary incidence$/u,
    );
    const torn: Map<number, number> = new Map([[0, 0], [1, 0], [3, 0], [4, 1], [2, 1], [5, 1], [6, 1], [7, 1]]);
    assert.throws(
      () => extractRecoveryFeatureChartSeams(context({ chartOf: torn }), fail, edge, lex),
      /^Error: a maximal feature bank is not one supported chart path$/u,
    );
    assert.throws(
      () => extractRecoveryFeatureChartSeams(context({ charts: [left] }), fail, edge, lex),
      /^Error: feature or source-triangle ownership is incomplete$/u,
    );
  });
});
