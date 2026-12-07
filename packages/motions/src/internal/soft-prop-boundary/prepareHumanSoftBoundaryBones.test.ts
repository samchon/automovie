import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieIndexedSoftCloth } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanSoftBoundaryBones } from "./prepareHumanSoftBoundaryBones";

const DOMAIN: IAutoMovieIndexedSoftCloth = {
  type: "indexed-cloth",
  version: 1,
  units: "meter",
  id: "scarf",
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

describe("prepareHumanSoftBoundaryBones", async () => {
  const { state } = await standingPerformanceState();

  test("resolves hand bones only inside active grip windows and returns empty frames outside", () => {
    // dt = 0.25, count = 4 => steps 0..4 cover 0..1 s.
    // Right hand grips from 0.25 s to 0.75 s => steps 1..3.
    const bones = prepareHumanSoftBoundaryBones(
      state,
      DOMAIN,
      [
        {
          subject: "actor",
          side: "right",
          start: 0.25,
          end: 0.75,
          offset: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
      4,
      0.25,
    )("actor");

    assert.equal(bones(0).length, 0);
    assert.ok(bones(1)[AutoMovieEngineBoneIndex.rightHand] !== undefined);
    assert.ok(bones(2)[AutoMovieEngineBoneIndex.rightHand] !== undefined);
    assert.ok(bones(3)[AutoMovieEngineBoneIndex.rightHand] !== undefined);
    assert.equal(bones(1)[AutoMovieEngineBoneIndex.leftHand], undefined);
    assert.equal(bones(4).length, 0);
  });

  test("resolves fixed anchor bones at every step alongside active grip hands", () => {
    const anchored: IAutoMovieIndexedSoftCloth = {
      ...DOMAIN,
      anchors: [
        { id: "a0", particle: 0, position: { x: 0, y: 0, z: 0 }, binding: { kind: "actor-bone", actor: "actor", bone: "head", offset: { x: 0, y: 0, z: 0 } } },
      ],
    };
    const bones = prepareHumanSoftBoundaryBones(state, anchored, [], 2, 0.5)("actor");
    for (const k of [0, 1, 2])
      assert.ok(bones(k)[AutoMovieEngineBoneIndex.head] !== undefined, `step ${k}`);
  });
});
