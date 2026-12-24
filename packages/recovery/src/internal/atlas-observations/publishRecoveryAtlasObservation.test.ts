import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoveryAtlasObservationPublish,
  IAutoMovieRecoveryPendingChartObservation,
} from "@automovie/interface";

import { createRecoveryChartBoundary } from "../chart-boundaries/createRecoveryChartBoundary";
import { publishRecoveryAtlasObservation } from "./publishRecoveryAtlasObservation";

describe("publishRecoveryAtlasObservation", (): void => {
  /** A 2 x 1 mm strip of two unit squares at z = 0, cut between levels 0 and 1 mm. */
  const input: IAutoMovieRecoveryAtlasObservationInput = {
    verticesMm: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0]],
    triangles: [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]],
    axis: [0, 1, 0],
    levelsMm: [0, 1, 3],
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
  /** The named entries of a published record whose type is only `object`. */
  function pick(record: object, keys: readonly string[]): Record<string, unknown> {
    return Object.fromEntries(Object.entries(record).filter(([key]): boolean => keys.includes(key)));
  }
  function context(
    pending: IAutoMovieRecoveryPendingChartObservation[],
    records: object[] = [],
  ): IAutoMovieRecoveryAtlasObservationPublish.IContext & { unsupported: () => number } {
    let unsupported: number = 0;
    return {
      input,
      pending,
      boundaryOwner: createRecoveryChartBoundary({ toleranceMm: input.toleranceMm, maxSpans: input.maxSpans, cornerDegrees: input.cornerDegrees }),
      fittedCharts: [],
      controls: [],
      patches: [],
      charts: [],
      privateLedger: [],
      representedFaces: new Set(),
      encounteredFaces: new Set([10, 11, 12, 13]),
      failedSelectedComponents: new Set(),
      // Doubled triangle areas: each unit right triangle has |n| = 1.
      sourceNormals: [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]],
      inventory: [],
      order: [0, 1],
      selection: { intervals: [0, 1], windowMm: null, wholeSlabBoundsMm: null, excludedIntervals: 0 },
      visitedIntervalIds: [0],
      visitedIntervals: 1,
      visitedComponents: 1,
      incrementUnsupported: (): void => {
        unsupported++;
      },
      unsupportedCount: (): number => unsupported,
      unsupported: (): number => unsupported,
      observe: (record: object): void => {
        records.push(record);
      },
    };
  }

  test("publishes an unqualified empty atlas with its coverage ledger", (): void => {
    const result = publishRecoveryAtlasObservation(context([]));
    assert.deepEqual([result.geometry.patches, result.charts, result.privateLedger], [[], [], []]);
    assert.deepEqual(
      [result.geometry.sourceFit?.qualified, result.geometry.sourceFit?.maximumResidual, result.geometry.sourceFit?.unqualifiedPatches],
      [false, null, []],
    );
    assert.deepEqual([result.geometry.topologyDomain, result.geometry.tolerance], ["strip", 0.01 * 0.001]);
    assert.deepEqual(
      pick(result.coverage, [
        "complete",
        "plannedIntervals",
        "sourceIntervals",
        "visitedIntervals",
        "unvisitedIntervals",
        "unvisitedIntervalIds",
        "representedCharts",
        "preparedCharts",
        "encounteredSourceFaces",
        "representedSourceFaces",
        "sourceFaces",
        "sourceAreaMm2",
        "intervalWidthsMm",
        "unsupportedComponents",
      ]),
      {
        complete: false,
        plannedIntervals: 2,
        sourceIntervals: 2,
        visitedIntervals: 1,
        unvisitedIntervals: 1,
        unvisitedIntervalIds: [1],
        representedCharts: 0,
        preparedCharts: 0,
        encounteredSourceFaces: 4,
        representedSourceFaces: 0,
        sourceFaces: 4,
        sourceAreaMm2: 2,
        intervalWidthsMm: [1],
        unsupportedComponents: 0,
      },
    );
  });

  test("transfers one fitted chart's metre coefficients, faces and outcome", (): void => {
    const outcomes: object[] = [];
    const prepared: IAutoMovieRecoveryPendingChartObservation = {
      chart: {
        name: "strip",
        verticesMm: [...input.verticesMm],
        triangles: input.triangles.map((t): [number, number, number] => [t[0], t[1], t[2]]),
        physicalKeys: ["p0", "p1", "p2", "p3", "p4", "p5"],
        sides: [[0, 1, 2], [2, 5], [3, 4, 5], [0, 3]],
        insertions: [],
      },
      interval: 0,
      beforeMm: 0,
      afterMm: 1,
      component: 3,
      sourceFaces: [10, 11, 12, 13],
      sourceChart: "four-natural-side-disk",
      diskConstruction: { seam: null },
      outcomes,
    };
    const records: object[] = [];
    const fitting = context([prepared], records);
    const result = publishRecoveryAtlasObservation(fitting);
    assert.equal(result.charts.length, 1);
    assert.equal(fitting.fittedCharts.length, 1);
    assert.deepEqual([...fitting.representedFaces].sort(), [10, 11, 12, 13]);
    assert.ok(result.geometry.patches.length > 0);
    // Every control is in metres: the strip spans at most 2 mm.
    for (const control of result.geometry.controls)
      assert.ok(Math.max(Math.abs(control.x), Math.abs(control.y), Math.abs(control.z)) <= 0.002 + 1e-9);
    for (const patch of result.geometry.patches)
      for (const id of patch.controlIds) assert.ok(id >= 0 && id < result.geometry.controls.length);
    assert.deepEqual(outcomes.map((outcome: object) => pick(outcome, ["component", "chart", "reason"])), [{ component: 3, chart: "strip", reason: null }]);
    assert.deepEqual(records.map((record: object) => pick(record, ["phase", "chart", "pendingCharts"])), [
      { phase: "common-network-chart-fit", chart: "strip", pendingCharts: 1 },
    ]);
    assert.deepEqual(pick(result.coverage, ["representedCharts", "preparedCharts", "representedSourceFaces"]), {
      representedCharts: 1,
      preparedCharts: 1,
      representedSourceFaces: 4,
    });
    assert.equal(fitting.unsupported(), 0);
  });

  test("accepts a cut disk by the same rule as a natural rectangle", (): void => {
    for (const sourceChart of ["four-natural-side-disk", "physical-arclength-four-arc-disk"]) {
      const result = publishRecoveryAtlasObservation(context([
        {
          chart: {
            name: "strip",
            verticesMm: [...input.verticesMm],
            triangles: input.triangles.map((t): [number, number, number] => [t[0], t[1], t[2]]),
            physicalKeys: ["p0", "p1", "p2", "p3", "p4", "p5"],
            sides: [[0, 1, 2], [2, 5], [3, 4, 5], [0, 3]],
            insertions: [],
          },
          interval: 0,
          beforeMm: 0,
          afterMm: 1,
          component: 3,
          sourceFaces: [0, 1, 2, 3],
          sourceChart,
          diskConstruction: null,
          outcomes: [],
        },
      ]));
      // A flat strip is reproduced exactly by one bicubic chart.
      assert.equal(result.geometry.sourceFit?.qualified, true);
      assert.deepEqual(result.geometry.sourceFit?.unqualifiedPatches, []);
      assert.deepEqual(result.charts.map((chart: object) => pick(chart, ["externalBoundaryAuthorityQualified"])), [{ externalBoundaryAuthorityQualified: true }]);
    }
  });

  test("calls the coverage complete only when nothing was left out", (): void => {
    const covered = {
      ...context([]),
      input: { ...input, levelsMm: [0, 1] },
      representedFaces: new Set([0, 1, 2, 3]),
      selection: { intervals: [0], windowMm: null, wholeSlabBoundsMm: null, excludedIntervals: 0 },
    };
    assert.deepEqual(pick(publishRecoveryAtlasObservation(covered).coverage, ["complete"]), { complete: true });
    for (const lacking of [
      { representedFaces: new Set([0, 1, 2]) },
      { visitedIntervals: 0 },
      { unsupportedCount: (): number => 1 },
      { input: { ...covered.input, levelsMm: [0, 0.5] } },
    ])
      assert.deepEqual(pick(publishRecoveryAtlasObservation({ ...covered, ...lacking }).coverage, ["complete"]), { complete: false });
  });
});
