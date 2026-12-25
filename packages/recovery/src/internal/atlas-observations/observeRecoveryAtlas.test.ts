import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryAtlasObservationInput } from "@automovie/interface";

import { observeRecoveryAtlas } from "./observeRecoveryAtlas";

describe("observeRecoveryAtlas", (): void => {
  /** A flat 2 x 1 mm strip lying wholly inside the one slab -1 < y < 2 mm. */
  const input: IAutoMovieRecoveryAtlasObservationInput = {
    verticesMm: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0]],
    triangles: [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]],
    axis: [0, 1, 0],
    levelsMm: [-1, 2],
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

  test("inventories the one wholly interior disk without fitting it", (): void => {
    const records: object[] = [];
    const result = observeRecoveryAtlas({ ...input, inventoryOnly: true }, (record: object): void => {
      records.push(record);
    });
    assert.deepEqual(result.geometry.patches, []);
    assert.deepEqual(
      pick(result.coverage, ["inventoryOnly", "inventoryCandidateCharts", "representedCharts", "visitedIntervals", "visitedIntervalIds", "encounteredSourceFaces", "sourceFaces", "sourceAreaMm2", "intervalWidthsMm"]),
      {
        inventoryOnly: true,
        inventoryCandidateCharts: 1,
        representedCharts: 0,
        visitedIntervals: 1,
        visitedIntervalIds: [0],
        encounteredSourceFaces: 4,
        sourceFaces: 4,
        sourceAreaMm2: 2,
        intervalWidthsMm: [3],
      },
    );
    assert.equal(result.privateLedger.length, 1);
    // Its one boundary is entirely physical, so it is prepared as a general disk of the whole strip.
    const candidates: unknown = pick(result.coverage, ["inventoryCandidates"]).inventoryCandidates;
    assert.ok(Array.isArray(candidates));
    // The four real corners divide the border into sides of three, two, three and two observations.
    assert.deepEqual(
      candidates.map((candidate: object) => pick(candidate, ["vertices", "triangles", "boundaryObservations", "feature"])),
      [{ vertices: 6, triangles: 4, boundaryObservations: 10, feature: false }],
    );
    assert.deepEqual(
      records.map((record: object) => pick(record, ["phase", "interval", "visitedIntervals"])),
      [{ phase: "event-chart-observation", interval: 0, visitedIntervals: 1 }],
    );
  });

  test("stops visiting intervals at the interval budget", (): void => {
    const result = observeRecoveryAtlas({ ...input, levelsMm: [-1, 2, 5], maxIntervals: 1, inventoryOnly: true });
    assert.deepEqual(pick(result.coverage, ["visitedIntervals", "unvisitedIntervals", "visitedIntervalIds", "unvisitedIntervalIds"]), {
      visitedIntervals: 1,
      unvisitedIntervals: 1,
      visitedIntervalIds: [0],
      unvisitedIntervalIds: [1],
    });
    assert.equal(result.privateLedger.length, 1);
  });

  test("assumes a corner threshold of 45 degrees for one that has no meaning, and tells it", (): void => {
    const plain = observeRecoveryAtlas({ ...input, inventoryOnly: true });
    for (const cornerDegrees of [0, 180]) {
      const { findings, ...rest } = observeRecoveryAtlas({ ...input, cornerDegrees, inventoryOnly: true });
      assert.deepEqual(rest, plain);
      assert.deepEqual(findings?.map((finding) => [finding.path, finding.value]), [["$input.cornerDegrees", cornerDegrees]]);
    }
  });

  test("observes without a hint about the order of work that names nothing, and tells it", (): void => {
    const plain = observeRecoveryAtlas({ ...input, priorityFaces: [0], inventoryOnly: true });
    const { findings, ...rest } = observeRecoveryAtlas({ ...input, priorityFaces: [4, 0, -1], inventoryOnly: true });
    assert.deepEqual(rest, plain);
    assert.deepEqual(findings?.map((finding) => [finding.path, finding.value]), [["$input.priorityFaces", [4, -1]]]);
  });
});
