import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanPostureRootFrame } from "./readHumanPostureRootFrame";

const posture: IAutoMovieMotionHumanPosture = {
  root: { x: 2, y: 1, z: 3 },
  yaw: 90,
  pitch: 0,
  roll: 0,
  limbs: {},
  joints: {},
};
const yaw = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};

test("reads the authored heading at the unchanged root when the body has no turn", (): void => {
  const frame = readHumanPostureRootFrame(posture);
  assert.deepEqual(frame.position, { x: 2, y: 1, z: 3 });
  assert(Math.abs(frame.rotation.y - yaw.y) < 1e-12);
  assert(Math.abs(frame.rotation.w - yaw.w) < 1e-12);
});

test("applies the whole-body turn after heading and around its own world pivot", (): void => {
  const frame = readHumanPostureRootFrame({
    ...posture,
    rotation: { about: { x: 1, y: 1, z: 1 }, turn: yaw },
  });
  const { position } = frame;
  // The +Y quarter-turn sends the offset (1, 0, 2) to (2, 0, -1).
  assert(Math.hypot(position.x - 3, position.y - 1, position.z) < 1e-12);
  const forward = AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
    x: 0,
    y: 0,
    z: 1,
  });
  // Two quarter-turns from +Z leave the body facing -Z.
  assert(Math.hypot(forward.x, forward.y, forward.z + 1) < 1e-12);
  assert.deepEqual(posture.root, { x: 2, y: 1, z: 3 });
});
