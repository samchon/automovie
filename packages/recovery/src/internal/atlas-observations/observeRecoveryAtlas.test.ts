import type { IAutoMovieRecoveryAtlasObservationInput } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
    // The disk preparation inserts the quarter points (1.5, 0, 0) and (0.5, 1, 0) of the 6 mm perimeter and
    // splits the two same-side chords at their midpoints: 6 + 2 + 2 vertices and 4 + 2 + 2 * 2 faces. Its four
    // sides hold three observations each, the eight boundary vertices with the four corners counted twice.
    assert.deepEqual(
      candidates.map((candidate: object) => pick(candidate, ["vertices", "triangles", "boundaryObservations", "feature"])),
      [{ vertices: 10, triangles: 10, boundaryObservations: 12, feature: false }],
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

  test("refuses an open corner threshold and a priority outside the source", (): void => {
    for (const cornerDegrees of [0, 180])
      assert.throws(() => observeRecoveryAtlas({ ...input, cornerDegrees }), /^Error: Boundary corner policy must lie strictly between zero and 180 degrees$/u);
    assert.throws(() => observeRecoveryAtlas({ ...input, priorityFaces: [4] }), /^Error: Private work priorities must address original source faces$/u);
  });
});
