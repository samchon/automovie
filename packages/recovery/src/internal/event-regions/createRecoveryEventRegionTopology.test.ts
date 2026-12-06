import type { IAutoMovieRecoveryEventRegion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventRegionCells } from "./createRecoveryEventRegionCells";
import { createRecoveryEventRegionSource } from "./createRecoveryEventRegionSource";
import { createRecoveryEventRegionTopology } from "./createRecoveryEventRegionTopology";

describe("createRecoveryEventRegionTopology", (): void => {
  // Two right triangles hinged at a right angle on the edge (0,0,0)-(0,4,0),
  // consistently oriented, with heights measured along +y.
  const source: IAutoMovieRecoveryEventRegion.ISource = {
    verticesMm: [[0, 0, 0], [0, 4, 0], [4, 0, 0], [0, 0, 4]],
    triangles: [[0, 2, 1], [0, 1, 3]],
    canon: Int32Array.of(0, 1, 2, 3),
    heights: [0, 4, 0, 0],
    incidence: "raw",
  };

  test("joins both cells through the hinge into one component", (): void => {
    const prepared = createRecoveryEventRegionSource(source);
    const work = createRecoveryEventRegionCells(source, prepared, { beforeMm: 0, afterMm: 4, candidates: [0, 1], ports: [] });
    const topology = createRecoveryEventRegionTopology(source, prepared, work);
    const shared = [...topology.edges.values()].filter((occurrences): boolean => occurrences.length === 2);
    assert.equal(shared.length, 1);
    assert.deepEqual(shared[0].map((occurrence): number => occurrence.face).sort(), [0, 1]);
    assert.equal(work.result.components.length, 1);
    assert.equal(new Set(shared[0].map((occurrence): number => occurrence.component)).size, 1);
    assert.equal(topology.cellOccurrences.size, 2);
  });
});
