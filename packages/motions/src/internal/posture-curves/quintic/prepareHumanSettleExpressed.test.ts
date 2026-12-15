import { vclose } from "@automovie/config";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieMotionHumanPosture, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { IDENTITY } from "../../reference-frames/IDENTITY";
import { ZERO } from "../../reference-frames/ZERO";
import { prepareHumanSettleExpressed } from "./prepareHumanSettleExpressed";

test("expresses the wrist and elbow in the moving support while keeping a bone attachment local", () => {
  const quarter = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
  const frame: IAutoMovieRigidTransform = { position: { x: 4, y: 2, z: 1 }, rotation: quarter };
  const local: IAutoMovieMotionHumanPosture = {
    root: { x: 1, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {},
    limbs: {
      rightArm: { point: { x: 0, y: 1, z: 0 }, bend: { x: 1, y: 1, z: 0 }, rotation: IDENTITY },
      leftLeg: { point: ZERO, bend: { x: 0, y: 0, z: 1 }, on: "hips" },
    },
  };
  const world = prepareHumanSettleExpressed(local)(frame);
  assert.ok(vclose(world.root, { x: 4, y: 3, z: 1 }, 1e-12));
  const arm = world.limbs.rightArm!;
  assert.ok(vclose(arm.point, { x: 3, y: 2, z: 1 }, 1e-12));
  assert.ok(vclose(arm.bend, { x: 3, y: 3, z: 1 }, 1e-12));
  assert.ok(AutoMovieCoreQuaternion.angle(arm.rotation!, quarter) < 1e-7);
  assert.equal(world.limbs.leftLeg, local.limbs.leftLeg);
  const restored = prepareHumanSettleExpressed(world, frame)({ position: ZERO, rotation: IDENTITY });
  assert.ok(vclose(restored.limbs.rightArm!.point, local.limbs.rightArm!.point, 1e-12));
  assert.ok(vclose(restored.limbs.rightArm!.bend, local.limbs.rightArm!.bend, 1e-12));
});
