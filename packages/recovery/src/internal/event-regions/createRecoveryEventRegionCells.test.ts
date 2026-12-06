import type { IAutoMovieRecoveryEventRegion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventRegionCells } from "./createRecoveryEventRegionCells";
import { createRecoveryEventRegionSource } from "./createRecoveryEventRegionSource";

describe("createRecoveryEventRegionCells", (): void => {
  // Two right triangles hinged at a right angle on the edge (0,0,0)-(0,4,0),
  // consistently oriented, with heights measured along +y.
  const source: IAutoMovieRecoveryEventRegion.ISource = {
    verticesMm: [[0, 0, 0], [0, 4, 0], [4, 0, 0], [0, 0, 4]],
    triangles: [[0, 2, 1], [0, 1, 3]],
    canon: Int32Array.of(0, 1, 2, 3),
    heights: [0, 4, 0, 0],
    incidence: "raw",
  };
  const prepared = createRecoveryEventRegionSource(source);

  test("creates one two-dimensional cell per candidate face inside the scalar interval", (): void => {
    const work = createRecoveryEventRegionCells(source, prepared, { beforeMm: 0, afterMm: 4, candidates: [0, 1], ports: [] });
    assert.deepEqual([work.lower, work.upper], [0, 4]);
    assert.equal(work.result.cells.length, 2);
    assert.deepEqual(work.result.cells.map((cell): number => cell.face), [0, 1]);
    assert.ok(work.result.cells.every((cell): boolean => cell.dimension === 2));
    assert.deepEqual([...work.faceCells.keys()], [0, 1]);
  });

  test("refuses reversed bounds and unordered candidates", (): void => {
    assert.throws(
      () => createRecoveryEventRegionCells(source, prepared, { beforeMm: 4, afterMm: 0, candidates: [0, 1], ports: [] }),
      /Increasing event-region bounds/u,
    );
    assert.throws(
      () => createRecoveryEventRegionCells(source, prepared, { beforeMm: 0, afterMm: 4, candidates: [1, 0], ports: [] }),
      /increasing original face addresses/u,
    );
  });
});
