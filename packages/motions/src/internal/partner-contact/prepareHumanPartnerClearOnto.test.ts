import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPartnerClearOnto } from "./prepareHumanPartnerClearOnto";

/** A placed partner segment, named by its bone only. */
function placed(bone: "head" | "chest" | "hips"): IAutoMovieMotionHumanColliders.IPlaced {
  return {
    bone,
    pose: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    shapes: [],
  };
}

/** A standing posture whose left arm already keeps clear of its own hips. */
function posture(): IAutoMovieMotionHumanPosture {
  return {
    root: { x: 0, y: 0.9, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {
      leftArm: {
        point: { x: 0.3, y: 1.2, z: 0.3 },
        bend: { x: 0.4, y: 1.1, z: 0 },
        clear: [placed("hips")],
      },
    },
  };
}

test("appends the partner's obstacles after the goal's own, without mutating it", () => {
  const before = posture();
  const after = prepareHumanPartnerClearOnto("leftArm")(before, [placed("head"), placed("chest")]);
  assert.deepEqual(after.limbs.leftArm!.clear!.map(({ bone }) => bone), ["hips", "head", "chest"]);
  assert.equal("rests" in after.limbs.leftArm!, false);
  assert.deepEqual(before.limbs.leftArm!.clear!.map(({ bone }) => bone), ["hips"]);
  assert.equal(after.limbs.leftArm!.point, before.limbs.leftArm!.point);
});

test("adds rest segments only when some are given or the goal already rests", () => {
  const add = prepareHumanPartnerClearOnto("leftArm");
  const rested = add(posture(), [], [placed("chest")]);
  assert.deepEqual(rested.limbs.leftArm!.rests!.map(({ bone }) => bone), ["chest"]);
  const again = add(rested, [], []);
  assert.deepEqual(again.limbs.leftArm!.rests!.map(({ bone }) => bone), ["chest"]);
});

test("returns the same posture when the limb has no goal", () => {
  const before = posture();
  assert.equal(prepareHumanPartnerClearOnto("rightArm")(before, [placed("head")]), before);
});
