import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { standingPerformanceState } from "../../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareSettlement } from "./prepareSettlement";

const CLOTH: IAutoMovieIndexedSoftCloth = {
  type: "indexed-cloth",
  version: 1,
  units: "meter",
  id: "cloth",
  rest: [0, 1, 0, 1, 1, 0, 0, 0, 0],
  indices: [0, 1, 2],
  mass: [1, 1, 1],
  solver: {
    fixedStepDuration: 0.5,
    gravity: { x: 0, y: -9.81, z: 0 },
    drag: 0,
    iterations: 2,
    stretchCompliance: 0.01,
    referenceSpeed: 1,
    maxSteps: 10,
  },
  anchors: [
    { id: "a0", particle: 0, position: { x: 0, y: 1, z: 0 } },
    { id: "a1", particle: 1, position: { x: 1, y: 1, z: 0 } },
  ],
  states: [],
  colliders: [],
  wind: null,
  selfCollision: false,
  contact: null,
};

describe("prepareSettlement", async () => {
  const cloth: IAutoMovieMotionHumanProp = {
    subject: "cloth",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    soft: CLOTH,
  };
  const { state } = await standingPerformanceState([cloth]);
  const noBones = () => (): IAutoMovieResolvedBones => [];

  test("advances on demand via at() and keeps pinned particles fixed when finishing", () => {
    const settlement = prepareSettlement(
      state,
      CLOTH,
      new Set([0, 1]),
      noBones,
      0.5,
      undefined,
      [],
      undefined,
    );
    const step0 = settlement.at(0);
    assert.deepEqual(Array.from(step0), CLOTH.rest);
    const step2 = settlement.at(2);
    assert.ok(step2[7]! < 0);
    const result = settlement.finish(3);
    assert.equal(result.steps.length, 4);
    assert.deepEqual(result.hands, []);
  });

  test("restarts and replaces an authored anchor when a grip holds that particle", () => {
    const gripWindow = {
      subject: "actor",
      side: "right" as const,
      start: 0,
      end: 1.5,
      offset: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const settlement = prepareSettlement(
      state,
      CLOTH,
      new Set([0, 1]),
      noBones,
      0.5,
      undefined,
      [gripWindow],
      undefined,
    );
    settlement.at(1);
    settlement.hold({
      particle: 0,
      person: "actor",
      side: "right",
      start: 0,
      end: 1.5,
      place: (k: number) => ({ x: 0, y: 1 + 0.2 * k, z: 0 }),
    });
    const result = settlement.finish(2);
    assert.deepEqual(
      result.hands.map(({ person, side, particle }) => ({ person, side, particle })),
      [{ person: "actor", side: "right", particle: 0 }],
    );
    // Particle 0 was moved by the replacing grip to y = 1.4 at step 2.
    assert.ok(Math.abs(result.steps[2]![1]! - 1.4) < 1e-12);
  });
});
