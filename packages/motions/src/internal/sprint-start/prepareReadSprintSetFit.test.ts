import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../test/src/support/unit";
import { prepareReadSprintSetFit } from "./prepareReadSprintSetFit";

const UPRIGHT: IAutoMovieMotionHumanPosture = {
  root: { x: 0.5, y: 1, z: -2 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

test("reads the hips at root plus rest offset and mirrors the feet and palms of a symmetric pose", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const restHips = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const fit = prepareReadSprintSetFit(body)(UPRIGHT);
  assert.ok(
    Math.hypot(
      fit.hips.x - (0.5 + restHips.x),
      fit.hips.y - (1 + restHips.y),
      fit.hips.z - (-2 + restHips.z),
    ) <= 1e-9,
  );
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

test("carries the posture's pitch and reads a pitched pose's hips rotated about the root", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const restHips = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const rotatedHips = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(40),
    restHips,
  );
  const fit = prepareReadSprintSetFit(body)({ ...UPRIGHT, pitch: 40 });
  assert.equal(fit.pitch, 40);
  assert.ok(
    Math.hypot(
      fit.hips.x - (0.5 + rotatedHips.x),
      fit.hips.y - (1 + rotatedHips.y),
      fit.hips.z - (-2 + rotatedHips.z),
    ) <= 1e-9,
  );
});
