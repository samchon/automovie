import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryAtlasObservationInput } from "@automovie/interface";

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

  test("prepares the source and tells the settings of the later fit that have no meaning", (): void => {
    const cases: [Partial<IAutoMovieRecoveryAtlasObservationInput>, string][] = [
      [{ maxCharts: 0 }, "$input.maxCharts"],
      [{ maxSpans: 0 }, "$input.maxSpans"],
      [{ toleranceMm: 0 }, "$input.toleranceMm"],
      [{ tessellation: { ...input.tessellation, maxVertices: 2 } }, "$input.tessellation.maxVertices"],
    ];
    for (const [change, path] of cases) {
      const prepared = prepareRecoveryAtlasObservationSource({ ...input, ...change });
      assert.deepEqual(prepared.heights, [0, 4, 0, 0]);
      assert.deepEqual(prepared.findings?.map((finding) => finding.path), [path]);
    }
    assert.equal(prepareRecoveryAtlasObservationSource(input).findings, undefined);
  });

  test("puts levels, intervals and the window in order and tells each change once", (): void => {
    const { findings, order, selection } = prepareRecoveryAtlasObservationSource({
      ...input,
      levelsMm: [4, 0, 2, 2],
      intervalOrder: [1, 1],
      scalarWindowMm: { lowerMm: 1, upperMm: 0 },
    });
    assert.deepEqual(order, [1, 0]);
    assert.deepEqual([selection.intervals, selection.windowMm], [[0], [0, 1]]);
    assert.equal(selection.findings, undefined);
    assert.deepEqual(
      findings?.map((finding) => finding.path).sort(),
      ["$input.intervalOrder", "$input.levelsMm", "$input.scalarWindowMm"],
    );
  });

  test("refuses levels without a slab, an unnamed domain and a zero sweep direction", (): void => {
    const invalid: [Partial<IAutoMovieRecoveryAtlasObservationInput>, RegExp][] = [
      [{ levelsMm: [0, 0] }, /Two different automatic levels/u],
      [{ levelsMm: [0] }, /Two different automatic levels/u],
      [{ topologyDomain: "" }, /a named domain/u],
      [{ axis: [0, 0, 0] }, /A sweep direction is required/u],
    ];
    for (const [change, message] of invalid)
      assert.throws(() => prepareRecoveryAtlasObservationSource({ ...input, ...change }), message);
  });
});
