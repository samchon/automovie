import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryAtlasObservationFeatures,
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoverySourceComponent,
} from "@automovie/interface";

import { observeRecoveryAtlasFeatures } from "./observeRecoveryAtlasFeatures";

describe("observeRecoveryAtlasFeatures", (): void => {
  /** Two unit squares sharing the crease p1-p4 between original faces 10 and 13. */
  const input: IAutoMovieRecoveryAtlasObservationInput = {
    verticesMm: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0]],
    triangles: [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]],
    axis: [0, 1, 0],
    levelsMm: [0, 1],
    exactCoordinateAliases: false,
    toleranceMm: 0.01,
    maxSpans: 16,
    cornerDegrees: 45,
    maxPatchesPerChart: 64,
    maxIterations: 1000,
    maxIntervals: 8,
    maxCharts: 8,
    topologyDomain: "strip",
    tessellation: { toleranceMm: 0.01, maxCells: 256, maxVertices: 4096 },
  };
  const component: IAutoMovieRecoverySourceComponent = {
    id: 3,
    cells: [0],
    faces: [10, 11, 12, 13],
    topology: {
      vertices: 6,
      edges: 9,
      faces: 4,
      euler: 1,
      manifold: true,
      orientable: true,
      inputOrientationConsistent: true,
      boundaryCycles: 1,
      genus: 0,
    },
    cycles: [],
    unresolvedBoundary: [],
    issueIds: [],
  };
  const ids: string[] = ["p0", "p1", "p2", "p3", "p4", "p5"];
  function context(
    request: IAutoMovieRecoveryAtlasObservationInput,
    pending: IAutoMovieRecoveryAtlasObservationFeatures.IContext["pending"] = [],
  ): IAutoMovieRecoveryAtlasObservationFeatures.IContext & { unsupported: () => number } {
    let unsupported: number = 0;
    return {
      input: request,
      name: "strip",
      positions: [...request.verticesMm],
      triangles: request.triangles.map((t): [number, number, number] => [t[0], t[1], t[2]]),
      vertexIds: ids,
      slots: new Map(ids.map((id: string, slot: number): [string, number] => [id, slot])),
      component,
      interval: 0,
      beforeMm: 0,
      afterMm: 1,
      pending,
      inventory: [],
      outcomes: [],
      triangleSourceFaces: [10, 11, 12, 13],
      featureEdges: [{ from: "p1", to: "p4", sourceEdge: "crease", sourceFaces: [10, 13], angleDegrees: 90 }],
      failedSelectedComponents: new Set(),
      incrementUnsupported: (): void => {
        unsupported++;
      },
      unsupported: (): number => unsupported,
    };
  }

  test("appends each prepared square to the pending batch as a feature-cut collar", (): void => {
    const fitting = context(input);
    observeRecoveryAtlasFeatures(fitting);
    assert.equal(fitting.pending.length, 2);
    for (const entry of fitting.pending) {
      assert.deepEqual(
        [entry.component, entry.interval, entry.sourceChart],
        [3, 0, "feature-cut-four-arc-collar"],
      );
      const construction: object | null = entry.diskConstruction;
      assert.ok(construction !== null);
      assert.deepEqual(
        Object.fromEntries(Object.entries(construction).filter(([key]): boolean => key === "featureEdges" || key === "featureArcs")),
        { featureEdges: 1, featureArcs: 1 },
      );
    }
    assert.deepEqual([fitting.outcomes, fitting.inventory, fitting.unsupported(), [...fitting.failedSelectedComponents]], [[], [], 0, []]);
  });

  test("records candidate counts without fitting in inventory-only mode", (): void => {
    const listed = context({ ...input, inventoryOnly: true });
    observeRecoveryAtlasFeatures(listed);
    assert.deepEqual(listed.pending, []);
    // Each unit square has four two-vertex sides.
    assert.deepEqual(
      listed.inventory.map((entry) => [entry.component, entry.vertices, entry.triangles, entry.boundaryObservations, entry.feature]),
      [
        ["strip", 4, 2, 8, true],
        ["strip", 4, 2, 8, true],
      ],
    );
    assert.deepEqual(listed.outcomes, [
      {
        component: 3,
        chart: null,
        sourceFaces: [10, 11, 12, 13],
        reason: "inventory-only-feature-candidates-not-fitted",
        candidateCharts: 2,
        unsupportedFeatureCharts: 0,
      },
    ]);
  });

  test("reports the piece past the remaining chart budget and marks the component failed", (): void => {
    const first = context(input);
    observeRecoveryAtlasFeatures(first);
    // Two pending charts against a budget of three leave room for one more.
    const limited = context({ ...input, maxCharts: 3 }, [...first.pending]);
    observeRecoveryAtlasFeatures(limited);
    assert.equal(limited.pending.length, 3);
    assert.deepEqual(
      limited.outcomes.map((outcome: object): unknown => ("reason" in outcome ? outcome.reason : null)),
      ["feature-preparation: feature-chart-work-prefix-exhausted"],
    );
    assert.deepEqual(
      limited.outcomes.map((outcome: object): unknown => ("code" in outcome ? outcome.code : null)),
      ["limit"],
    );
    assert.deepEqual([limited.unsupported(), [...limited.failedSelectedComponents]], [1, ["0:3"]]);
  });
});
