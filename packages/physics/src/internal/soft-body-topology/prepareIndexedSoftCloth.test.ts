import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieIndexedSoftCloth } from "@automovie/interface";

import { prepareIndexedSoftCloth } from "./prepareIndexedSoftCloth";

/** Two 3-4-5 triangles stitched along the three-metre edge. */
const panel: IAutoMovieIndexedSoftCloth = {
  type: "indexed-cloth",
  version: 1,
  id: "panel",
  units: "meter",
  rest: [0, 0, 0, 3, 0, 0, 0, 4, 0, 0, -4, 0],
  mass: [1, 1, 1, 1],
  indices: [0, 1, 2, 1, 0, 3],
  solver: {
    fixedStepDuration: 1 / 60,
    gravity: { x: 0, y: 0, z: 0 },
    drag: 0,
    iterations: 1,
    referenceSpeed: 1,
    maxSteps: 1,
    stretchCompliance: 0,
    dihedralCompliance: 0,
  },
  anchors: [],
  states: [],
  colliders: [],
  wind: null,
  selfCollision: false,
};

void test("compiles one directed hinge from oppositely oriented faces", () => {
  const topology = prepareIndexedSoftCloth(panel);
  assert.deepEqual(topology.triangles, [[0, 1, 2], [1, 0, 3]]);
  assert.deepEqual(
    topology.edges.map(({ vertices, length }) => [vertices, length]),
    [[[0, 1], 3], [[1, 2], 5], [[0, 2], 4], [[0, 3], 4], [[1, 3], 5]],
  );
  assert.deepEqual(Array.from(topology.bends), [0, 1, 2, 3]);
  assert.equal(topology.shortest, 3);
});

void test("reports the endpoints of a same-direction seam", () => {
  assert.throws(
    () => prepareIndexedSoftCloth({ ...panel, indices: [0, 1, 2, 0, 1, 3] }),
    { name: "RangeError", message: 'soft body "panel" has an invalid shared edge 0\u20131' },
  );
});

void test("reports an unrepresentable rest edge in a finite-area face", () => {
  assert.throws(
    () => prepareIndexedSoftCloth({
      ...panel,
      rest: [0, 0, 0, 1e155, 0, 0, 0, 1e-155, 0],
      mass: [1, 1, 1],
      indices: [0, 1, 2],
    }),
    { name: "RangeError", message: 'soft body "panel" has a degenerate rest edge 0\u20131' },
  );
});
