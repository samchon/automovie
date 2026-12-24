import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryAtlasObservationChart,
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoverySourceComponent,
} from "@automovie/interface";

import { observeRecoveryAtlasChart } from "./observeRecoveryAtlasChart";

describe("observeRecoveryAtlasChart", (): void => {
  /** A 2 x 1 mm strip of two unit squares; its boundary runs p0 p1 p2 p5 p4 p3. */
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
  const ids: string[] = ["p0", "p1", "p2", "p3", "p4", "p5"];
  const boundary: IAutoMovieRecoverySourceComponent.ICycle = {
    occurrences: [],
    nodes: ["p0", "p1", "p2", "p5", "p4", "p3"],
    orientation: "coherent",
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
    cycles: [boundary],
    unresolvedBoundary: [],
    issueIds: [],
  };
  /** The named entries of a published record whose type is only `object`. */
  function pick(record: object, keys: readonly string[]): Record<string, unknown> {
    return Object.fromEntries(Object.entries(record).filter(([key]): boolean => keys.includes(key)));
  }
  function context(
    overrides: Partial<IAutoMovieRecoveryAtlasObservationChart.IContext> = {},
  ): IAutoMovieRecoveryAtlasObservationChart.IContext {
    return {
      input,
      name: "strip",
      positions: [...input.verticesMm],
      triangles: input.triangles.map((t): [number, number, number] => [t[0], t[1], t[2]]),
      vertexIds: ids,
      slots: new Map(ids.map((id: string, slot: number): [string, number] => [id, slot])),
      component,
      interval: 0,
      beforeMm: 0,
      afterMm: 1,
      pending: [],
      inventory: [],
      outcomes: [],
      ...overrides,
    };
  }

  test("divides a strip at its four real corners, with its top and left sides reversed to chart order", (): void => {
    const fitting = context();
    assert(observeRecoveryAtlasChart(fitting).success);
    const [pending] = fitting.pending;
    assert.ok(pending !== undefined);
    assert.deepEqual(pending.chart, {
      name: "strip",
      verticesMm: fitting.positions,
      triangles: fitting.triangles,
      physicalKeys: ids,
      sides: [[0, 1, 2], [2, 5], [3, 4, 5], [0, 3]],
      insertions: [],
    });
    assert.deepEqual(
      [pending.interval, pending.beforeMm, pending.afterMm, pending.component, pending.sourceFaces, pending.sourceChart],
      [0, 0, 1, 3, [10, 11, 12, 13], "opened-four-sided-disk"],
    );
    assert.equal(pending.outcomes, fitting.outcomes);
    assert.notEqual(pending.sourceFaces, component.faces);
  });

  test("records an inventory-only candidate without queuing it", (): void => {
    const fitting = context({ input: { ...input, inventoryOnly: true } });
    assert(observeRecoveryAtlasChart(fitting).success);
    assert.deepEqual(fitting.pending, []);
    // Ten boundary observations: three, two, three and two per side.
    assert.deepEqual(fitting.inventory, [
      { chart: "strip", component: "strip", vertices: 6, triangles: 4, boundaryObservations: 10, feature: false },
    ]);
    assert.deepEqual(fitting.outcomes, [
      { component: 3, chart: null, sourceFaces: component.faces, reason: "inventory-only-candidate-not-fitted" },
    ]);
  });

  test("halves the longest sides of a disk without corners", (): void => {
    const fitting = context({ input: { ...input, cornerDegrees: 100 } });
    assert(observeRecoveryAtlasChart(fitting).success);
    const [pending] = fitting.pending;
    assert.ok(pending !== undefined);
    const construction: object | null = pending.diskConstruction;
    assert.ok(construction !== null);
    // Six unit boundary edges; no cut graph is needed for one boundary.
    assert.deepEqual(
      Object.entries(construction).filter(([key]): boolean => ["cutEdges", "duplicatedFanVertices", "sourceAreaDifferenceMm2", "perimeterMm"].includes(key)),
      [["cutEdges", 0], ["duplicatedFanVertices", 0], ["perimeterMm", 6], ["sourceAreaDifferenceMm2", 0]],
    );
    // No corner turns 100 degrees, so the least key, p0, begins the 6 mm border, which is halved twice:
    // 1.5 mm along it inserts 6 = (1.5, 0, 0) on p1-p2, and 4.5 mm inserts 7 = (0.5, 1, 0) on p4-p3.
    // Sides run bottom and right forward, top and left reversed to increasing UV.
    assert.deepEqual(pick(construction, ["insertedBoundaryVertices", "subdividedFixedSideChords"]), {
      insertedBoundaryVertices: 2,
      subdividedFixedSideChords: 2,
    });
    assert.deepEqual(pending.chart.sides, [[0, 1, 6], [6, 2, 5], [7, 4, 5], [0, 3, 7]]);
    // Chords 0-7 and 5-6 join two corners of one side; each is split at its midpoint, in edge-key order.
    assert.deepEqual(pending.chart.verticesMm.slice(6), [[1.5, 0, 0], [0.5, 1, 0], [0.25, 0.5, 0], [1.75, 0.5, 0]]);
    // Four faces, plus one per boundary insertion, plus two per split chord.
    assert.equal(pending.chart.triangles.length, 4 + 2 + 2 * 2);
  });

  test("opens a square tube into a disk whose corners are the ends of its seam", (): void => {
    const tube: string[] = ["p0", "p1", "p2", "p3", "p4", "p5", "p6", "p7"];
    const ring: [number, number, number][] = [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]];
    const fitting = context({
      positions: [...ring, ...ring.map(([x, , z]): [number, number, number] => [x, 1, z])],
      triangles: ring.flatMap((_, i): [number, number, number][] => [
        [i, (i + 1) % 4, 4 + ((i + 1) % 4)],
        [i, 4 + ((i + 1) % 4), 4 + i],
      ]),
      vertexIds: tube,
      slots: new Map(tube.map((id: string, slot: number): [string, number] => [id, slot])),
      component: {
        ...component,
        cycles: [
          { occurrences: [], nodes: ["p0", "p1", "p2", "p3"], orientation: "coherent" },
          { occurrences: [], nodes: ["p7", "p6", "p5", "p4"], orientation: "coherent" },
        ],
      },
    });
    assert(observeRecoveryAtlasChart(fitting).success);
    const [pending] = fitting.pending;
    assert.ok(pending !== undefined);
    // The two folds of each ring that the seam does not touch are no corners within the surface.
    const [bottom, right, top, left] = pending.chart.sides.map((side: number[]): number => side.length);
    assert.deepEqual([bottom, right].sort(), [2, 5]);
    assert.deepEqual([top, left], [bottom, right]);
    assert.equal(pending.chart.verticesMm.length, 10);
    assert.equal(pending.chart.triangles.length, 8);
  });
});
