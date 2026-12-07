import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { standingPerformanceState } from "../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanPerformanceSoftBoundary } from "./prepareHumanPerformanceSoftBoundary";

describe("prepareHumanPerformanceSoftBoundary", async () => {
  const hook: IAutoMovieMotionHumanProp = {
    subject: "hook",
    fixed: true,
    frame: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
  const { state } = await standingPerformanceState([hook]);
  const domain: IAutoMovieIndexedSoftCloth = {
    type: "indexed-cloth",
    version: 1,
    units: "meter",
    id: "curtain",
    rest: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    indices: [0, 1, 2],
    mass: [1, 1, 1],
    solver: {
      fixedStepDuration: 0.5,
      gravity: { x: 0, y: -9.81, z: 0 },
      drag: 0,
      iterations: 2,
      stretchCompliance: 0.01,
      referenceSpeed: 1,
      maxSteps: 4,
    },
    anchors: [
      { id: "a0", particle: 0, position: { x: 0, y: 0, z: 0 }, binding: { kind: "node", node: "hook", offset: { x: 0.5, y: 0, z: 0 } } },
    ],
    states: [],
    colliders: [
      {
        id: "arm",
        kind: "body-capsule",
        actor: "actor",
        capsule: { from: "leftUpperArm", to: "leftLowerArm", radius: 0.05 },
      },
    ],
    wind: null,
    selfCollision: false,
    contact: null,
  };

  test("resolves declared node anchors, active grip anchors, and body capsules at step k", () => {
    const bones = () => (k: number): IAutoMovieResolvedBones => {
      const list: IAutoMovieResolvedBone[] = [];
      const id = { x: 0, y: 0, z: 0, w: 1 };
      list[AutoMovieEngineBoneIndex.leftUpperArm] = {
        bone: "leftUpperArm",
        localRotation: id,
        worldRotation: id,
        worldPosition: { x: 0.2, y: 1.4, z: k * 0.1 },
      };
      list[AutoMovieEngineBoneIndex.leftLowerArm] = {
        bone: "leftLowerArm",
        localRotation: id,
        worldRotation: id,
        worldPosition: { x: 0.2, y: 1.1, z: k * 0.1 },
      };
      return list;
    };
    const prepare = prepareHumanPerformanceSoftBoundary(
      state,
      domain,
      bones,
      0.5,
      undefined,
      undefined,
    );
    const sample = prepare(domain.anchors)(2, [
      {
        particle: 2,
        person: "actor",
        side: "right",
        start: 0,
        end: 2,
        place: (step: number) => ({ x: step, y: 0.5, z: -1 }),
      },
    ]);
    assert.equal(sample.step, 2);
    assert.equal(sample.anchors.length, 2);
    // Particle 0 placed at hook (1,2,3) + offset (0.5,0,0) = (1.5,2,3).
    assert.ok(
      Math.hypot(
        sample.anchors[0]!.position.x - 1.5,
        sample.anchors[0]!.position.y - 2,
        sample.anchors[0]!.position.z - 3,
      ) < 1e-12,
    );
    // Particle 2 placed by active grip at step 2 -> (2, 0.5, -1).
    assert.deepEqual(sample.anchors[1], { particle: 2, position: { x: 2, y: 0.5, z: -1 } });
    // Capsule endpoints read from bones(2).
    assert.equal(sample.capsules.length, 1);
    assert.equal(sample.capsules[0]!.id, "arm");
    assert.equal(sample.capsules[0]!.radius, 0.05);
    assert.ok(Math.abs(sample.capsules[0]!.from.z - 0.2) < 1e-12);
    assert.ok(Math.abs(sample.capsules[0]!.to.y - 1.1) < 1e-12);
  });
});
