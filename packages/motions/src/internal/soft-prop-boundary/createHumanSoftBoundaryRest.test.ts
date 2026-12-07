import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieIndexedSoftCloth } from "@automovie/interface";

import { createHumanSoftBoundaryRest } from "./createHumanSoftBoundaryRest";

const DOMAIN: IAutoMovieIndexedSoftCloth = {
  type: "indexed-cloth",
  version: 1,
  units: "meter",
  id: "cloth",
  rest: [0, 0, 0, 1, 2, 3, 4, 5, 6],
  indices: [0, 1, 2],
  mass: [1, 1, 1],
  solver: {
    fixedStepDuration: 0.25,
    gravity: { x: 0, y: 0, z: 0 },
    drag: 0,
    iterations: 2,
    stretchCompliance: 0.01,
    referenceSpeed: 1,
    maxSteps: 4,
  },
  anchors: [],
  states: [],
  colliders: [],
  wind: null,
  selfCollision: false,
  contact: null,
};

describe("createHumanSoftBoundaryRest", () => {
  test("copies rest coordinates and overwrites only the initial boundary anchors without mutating domain.rest", () => {
    const out = createHumanSoftBoundaryRest(DOMAIN, {
      step: 0,
      anchors: [{ particle: 1, position: { x: 7, y: 8, z: 9 } }],
      capsules: [],
    });
    assert.deepEqual(out, [0, 0, 0, 7, 8, 9, 4, 5, 6]);
    assert.deepEqual(DOMAIN.rest, [0, 0, 0, 1, 2, 3, 4, 5, 6]);
  });
});
