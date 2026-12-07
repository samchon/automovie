import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieIndexedSoftCloth } from "@automovie/interface";

import { readHumanSoftHeldAnchors } from "./readHumanSoftHeldAnchors";

const BASE_DOMAIN: IAutoMovieIndexedSoftCloth = {
  type: "indexed-cloth",
  version: 1,
  units: "meter",
  id: "cloth",
  rest: [0, 0, 0, 1, 0, 0, 0, 1, 0],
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

describe("readHumanSoftHeldAnchors", () => {
  test("extracts only leftHand and rightHand actor-bone anchors in declared order", () => {
    const domain: IAutoMovieIndexedSoftCloth = {
      ...BASE_DOMAIN,
      anchors: [
        { id: "a0", particle: 0, position: { x: 0, y: 0, z: 0 }, binding: { kind: "node", node: "hook", offset: { x: 0, y: 0, z: 0 } } },
        { id: "a1", particle: 1, position: { x: 0, y: 0, z: 0 }, binding: { kind: "actor-bone", actor: "a", bone: "head", offset: { x: 0, y: 0, z: 0 } } },
        { id: "a2", particle: 2, position: { x: 0, y: 0, z: 0 }, binding: { kind: "actor-bone", actor: "a", bone: "rightHand", offset: { x: 0, y: 0, z: 0 } } },
        { id: "a3", particle: 3, position: { x: 0, y: 0, z: 0 } },
        { id: "a4", particle: 4, position: { x: 0, y: 0, z: 0 }, binding: { kind: "actor-bone", actor: "b", bone: "leftHand", offset: { x: 0, y: 0, z: 0 } } },
      ],
    };
    assert.deepEqual(readHumanSoftHeldAnchors(domain), [
      { particle: 2, person: "a", side: "right" },
      { particle: 4, person: "b", side: "left" },
    ]);
  });
});
