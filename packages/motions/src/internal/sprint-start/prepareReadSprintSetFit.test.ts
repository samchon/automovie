import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareReadSprintSetFit } from "./prepareReadSprintSetFit";

const UPRIGHT: IAutoMovieMotionHumanPosture = {
  root: { x: 0.5, y: 1, z: -2 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

test("reads the hips at the posture's root and mirrors the feet and palms of a symmetric pose", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const fit = prepareReadSprintSetFit(body)(UPRIGHT);
  assert.ok(Math.hypot(fit.hips.x - 0.5, fit.hips.y - 1, fit.hips.z + 2) <= 1e-9);
  assert.equal(fit.pitch, 0);
  assert.strictEqual(fit.joints, UPRIGHT.joints);
  // A neutral pose is symmetric about the body's sagittal plane through the root.
  const { left, right } = fit.feet;
  assert.ok(Math.abs(left.ankle.x - 0.5 + (right.ankle.x - 0.5)) <= 1e-9);
  assert.ok(Math.abs(left.ankle.y - right.ankle.y) <= 1e-9 && Math.abs(left.ankle.z - right.ankle.z) <= 1e-9);
  const palms = fit.palms;
  assert.ok(Math.abs(palms.left.point.x - 0.5 + (palms.right.point.x - 0.5)) <= 1e-9);
  for (const palm of [palms.left, palms.right]) {
    assert.ok(Math.abs(Math.hypot(palm.facing.x, palm.facing.y, palm.facing.z) - 1) <= 1e-9);
    assert.ok(Math.abs(Math.hypot(palm.forward.x, palm.forward.y, palm.forward.z) - 1) <= 1e-9);
  }
});

test("carries the posture's pitch and reads a pitched pose's hips at the same root", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const fit = prepareReadSprintSetFit(body)({ ...UPRIGHT, pitch: 40 });
  assert.equal(fit.pitch, 40);
  assert.ok(Math.hypot(fit.hips.x - 0.5, fit.hips.y - 1, fit.hips.z + 2) <= 1e-9);
});
