import type { IAutoMovieRecoveryAtlasObservationInput } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryAtlasObservationSource } from "./prepareRecoveryAtlasObservationSource";

describe("prepareRecoveryAtlasObservationSource", (): void => {
  const input: IAutoMovieRecoveryAtlasObservationInput = {
    verticesMm: [[0, 0, 0], [0, 4, 0], [4, 0, 0], [0, 0, 4]],
    triangles: [[0, 2, 1], [0, 1, 3]],
    axis: [0, 2, 0],
    levelsMm: [0, 2, 4],
    exactCoordinateAliases: false,
    toleranceMm: 0.01,
    maxSpans: 16,
    cornerDegrees: 45,
    maxPatchesPerChart: 64,
    maxIterations: 1000,
    maxIntervals: 8,
    maxCharts: 8,
    topologyDomain: "hinge",
    tessellation: { toleranceMm: 0.01, maxCells: 256, maxVertices: 4096 },
  };

  test("measures heights along the normalized sweep and orders intervals by default", (): void => {
    const prepared = prepareRecoveryAtlasObservationSource(input);
    assert.deepEqual(prepared.heights, [0, 4, 0, 0]);
    assert.deepEqual(prepared.order, [0, 1]);
    assert.deepEqual(prepared.selection.intervals.length, 2);
    const region = prepared.region({ beforeMm: 0, afterMm: 2, candidates: [0, 1], ports: [] });
    assert.equal(region.incidence, "raw");
  });

  test("keeps a caller interval order and welds exact coordinate aliases canonically", (): void => {
    const prepared = prepareRecoveryAtlasObservationSource({ ...input, intervalOrder: [1, 0], exactCoordinateAliases: true });
    assert.deepEqual(prepared.order, [1, 0]);
    assert.equal(prepared.region({ beforeMm: 0, afterMm: 2, candidates: [0, 1], ports: [] }).incidence, "canonical");
  });

  test("refuses unordered levels, empty budgets and a zero sweep direction", (): void => {
    const invalid: [Partial<IAutoMovieRecoveryAtlasObservationInput>, RegExp][] = [
      [{ levelsMm: [0, 0] }, /Increasing automatic levels/u],
      [{ levelsMm: [0] }, /Increasing automatic levels/u],
      [{ maxCharts: 0 }, /Increasing automatic levels/u],
      [{ topologyDomain: "" }, /Increasing automatic levels/u],
      [{ maxSpans: 0 }, /Positive fit and realization budgets/u],
      [{ tessellation: { ...input.tessellation, maxVertices: 2 } }, /Positive fit and realization budgets/u],
      [{ toleranceMm: 0 }, /Positive fit and realization budgets/u],
      [{ axis: [0, 0, 0] }, /A sweep direction is required/u],
    ];
    for (const [change, message] of invalid)
      assert.throws(() => prepareRecoveryAtlasObservationSource({ ...input, ...change }), message);
  });
});
