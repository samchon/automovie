import assert from "node:assert/strict";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import { test } from "vitest";

import { AutoMovieMotionHumanPose } from "./AutoMovieMotionHumanPose";

test("the baseline pose readers stay callable beside the declared form", (): void => {
  const turned = AutoMovieMotionHumanPose.heading({ yaw: 90, pitch: 0, roll: 0 });
  const ahead = AutoMovieCoreQuaternion.rotateVector(turned, { x: 0, y: 0, z: 1 });
  // A quarter heading turns forward into the horizontal side, keeping it level.
  assert.ok(Math.abs(Math.abs(ahead.x) - 1) < 1e-12 && Math.abs(ahead.y) < 1e-12 && Math.abs(ahead.z) < 1e-12);

  const back = AutoMovieMotionHumanPose.angles(
    AutoMovieMotionHumanPose.heading({ yaw: 30, pitch: 20, roll: -10 }),
  );
  assert.ok(Math.abs(back.yaw - 30) < 1e-9 && Math.abs(back.pitch - 20) < 1e-9 && Math.abs(back.roll + 10) < 1e-9);

  const rising = AutoMovieMotionHumanPose.risingAngles();
  assert.deepEqual(Object.keys(rising).sort(), ["halfKneel", "prone", "quadruped", "sit", "squat", "stood"]);
  rising.sit.leftUpperLeg = [0, 0, 0];
  assert.notDeepEqual(AutoMovieMotionHumanPose.risingAngles().sit.leftUpperLeg, [0, 0, 0]);

  const lying = AutoMovieMotionHumanPose.lyingAngles();
  assert.deepEqual(Object.keys(lying).sort(), ["lateralLeft", "lateralRight", "prone", "supine"]);

  // On the back, the body's long axis (+Y) lies level and the chest faces up.
  const supine = AutoMovieMotionHumanPose.heading(AutoMovieMotionHumanPose.lying({ yaw: 0, turn: 0 }));
  const along = AutoMovieCoreQuaternion.rotateVector(supine, { x: 0, y: 1, z: 0 });
  assert.ok(Math.abs(along.y) < 1e-9);
});
