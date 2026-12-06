import type { IAutoMovieRecoveryEventRegion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventRegion } from "./createRecoveryEventRegion";

describe("createRecoveryEventRegion", (): void => {
  // Two right triangles hinged at a right angle on the edge (0,0,0)-(0,4,0),
  // consistently oriented, with heights measured along +y.
  const source: IAutoMovieRecoveryEventRegion.ISource = {
    verticesMm: [[0, 0, 0], [0, 4, 0], [4, 0, 0], [0, 0, 4]],
    triangles: [[0, 2, 1], [0, 1, 3]],
    canon: Int32Array.of(0, 1, 2, 3),
    heights: [0, 4, 0, 0],
    incidence: "raw",
  };
  const region = createRecoveryEventRegion(source);

  test("owns both faces of the full scalar interval in one component with a shared hinge", (): void => {
    const observed: IAutoMovieRecoveryEventRegion.IResult = region({ beforeMm: 0, afterMm: 4, candidates: [0, 1], ports: [] });
    assert.deepEqual(observed.boundsMm, [0, 4]);
    assert.equal(observed.incidence, "raw");
    assert.equal(observed.components.length, 1);
    assert.deepEqual([...observed.components[0].faces].sort(), [0, 1]);
    assert.deepEqual(observed.coverage.candidateFaces, 2);
    // The hinge is the only source edge occurring in two faces.
    const byEdge: Map<string, number> = new Map();
    for (const occurrence of observed.occurrences) byEdge.set(occurrence.edge, (byEdge.get(occurrence.edge) ?? 0) + 1);
    assert.deepEqual([...byEdge.values()].filter((count: number): boolean => count === 2).length, 1);
  });

  test("clips each face to a narrower closed scalar interval and answers repeated queries independently", (): void => {
    const narrow: IAutoMovieRecoveryEventRegion.IResult = region({ beforeMm: 1, afterMm: 2, candidates: [0, 1], ports: [] });
    assert.deepEqual(narrow.boundsMm, [1, 2]);
    assert.equal(narrow.components.length, 1);
    assert.ok(narrow.occurrences.some((occurrence): boolean => occurrence.side === "before"));
    assert.ok(narrow.occurrences.some((occurrence): boolean => occurrence.side === "after"));
    const full: IAutoMovieRecoveryEventRegion.IResult = region({ beforeMm: 0, afterMm: 4, candidates: [0, 1], ports: [] });
    assert.deepEqual(full.boundsMm, [0, 4]);
  });
});
