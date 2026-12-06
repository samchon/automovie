import type {
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoveryEventRegion,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventRegion } from "../event-regions/createRecoveryEventRegion";
import { observeRecoveryAtlasCreases } from "./observeRecoveryAtlasCreases";

describe("observeRecoveryAtlasCreases", (): void => {
  // Two right triangles hinged at a right angle on the edge (0,0,0)-(0,4,0).
  const input: IAutoMovieRecoveryAtlasObservationInput = {
    verticesMm: [[0, 0, 0], [0, 4, 0], [4, 0, 0], [0, 0, 4]],
    triangles: [[0, 2, 1], [0, 1, 3]],
    axis: [0, 1, 0],
    levelsMm: [0, 4],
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
  const observed: IAutoMovieRecoveryEventRegion.IResult = createRecoveryEventRegion({
    verticesMm: input.verticesMm,
    triangles: input.triangles,
    canon: Int32Array.of(0, 1, 2, 3),
    heights: [0, 4, 0, 0],
    incidence: "raw",
  })({ beforeMm: 0, afterMm: 4, candidates: [0, 1], ports: [] });
  const byRaw: Map<string, string> = new Map(
    observed.occurrences.flatMap((occurrence): [string, string][] => [
      [occurrence.from, `word:${occurrence.from}`],
      [occurrence.to, `word:${occurrence.to}`],
    ]),
  );
  function creases(cornerDegrees: number, reason: string | null = null) {
    const marks: string[] = [];
    const result = observeRecoveryAtlasCreases({
      input: { ...input, cornerDegrees },
      observed,
      component: observed.components[0],
      sourceNormals: [[0, 0, 16], [16, 0, 0]],
      byRaw,
      mark: (value: string): void => {
        marks.push(value);
      },
      reason,
    });
    return { result, marks };
  }

  test("reports the right-angle hinge as one feature edge at or below the threshold", (): void => {
    const { result, marks } = creases(45);
    assert.deepEqual(marks, []);
    assert.deepEqual([...result.creaseFaces].sort(), [0, 1]);
    assert.equal(result.featureEdges.length, 1);
    const [edge] = result.featureEdges;
    assert.ok(edge !== undefined);
    assert.ok(Math.abs(edge.angleDegrees - 90) <= 1e-12);
    assert.deepEqual([...edge.sourceFaces].sort(), [0, 1]);
    assert.ok(edge.from.startsWith("word:") && edge.to.startsWith("word:"));
  });

  test("keeps a dihedral below the corner threshold smooth and skips a component already refused", (): void => {
    assert.deepEqual(creases(135).result, { creaseFaces: [], featureEdges: [] });
    assert.deepEqual(creases(45, "refused earlier").result, { creaseFaces: [], featureEdges: [] });
  });

  test("marks an overflowing normal-length product as unresolved instead of guessing an angle", (): void => {
    const marks: string[] = [];
    const result = observeRecoveryAtlasCreases({
      input,
      observed,
      component: observed.components[0],
      sourceNormals: [[0, 0, 1e300], [1e300, 0, 0]],
      byRaw,
      mark: (value: string): void => {
        marks.push(value);
      },
      reason: null,
    });
    assert.deepEqual(marks, ["source-crease-test-arithmetic-is-unresolved"]);
    assert.equal(result.featureEdges.length, 0);
  });
});
