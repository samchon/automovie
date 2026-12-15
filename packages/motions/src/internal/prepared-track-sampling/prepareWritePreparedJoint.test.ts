import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareWritePreparedJoint } from "./prepareWritePreparedJoint";

/** Flexion rising linearly from 0 to 20 degrees over [0, 1]. */
const RISE: IAutoMovieMotionHumanPreparedCurve = {
  times: [0, 1],
  width: 3,
  degree: 1,
  coefficients: [0, 20, 0, 0, 0, 0],
};

/** A joint track whose every property read is counted. */
function counted(
  track: IAutoMovieMotionHumanPreparedJoint,
  count: () => void,
): IAutoMovieMotionHumanPreparedJoint {
  return new Proxy(track, {
    get(target, key, receiver): unknown {
      count();
      return Reflect.get(target, key, receiver);
    },
  });
}

test("writes a replacing track's angles in any time order without reading the track again", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let reads: number = 0;
  const track: IAutoMovieMotionHumanPreparedJoint = counted(
    { type: "joint", bone: "rightLowerArm", blend: "replace", start: 0, end: 1, angles: RISE },
    () => ++reads,
  );
  const write = prepareWritePreparedJoint(body, track);
  const prepared: number = reads;
  for (const t of [1, 0, 0.5, 0.25, 1]) {
    const joints: IAutoMovieMotionHumanPosture["joints"] = { rightLowerArm: [70, 0, 0] };
    write(t, joints);
    const [flexion, abduction, twist] = joints.rightLowerArm!;
    assert.ok(Math.abs(flexion - 20 * t) < 1e-12 && Math.abs(abduction) < 1e-12 && Math.abs(twist) < 1e-12, `t=${t}`);
  }
  assert.equal(reads, prepared);
});

test("adds a weighted track onto the angles beneath and reads the track only while preparing", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let reads: number = 0;
  const track: IAutoMovieMotionHumanPreparedJoint = counted(
    {
      type: "joint",
      bone: "rightLowerArm",
      blend: "add",
      start: 0,
      end: 1,
      angles: RISE,
      weight: { times: [0, 1], width: 1, degree: 1, coefficients: [0.5, 0] },
    },
    () => ++reads,
  );
  const write = prepareWritePreparedJoint(body, track);
  const prepared: number = reads;
  for (const t of [0.5, 1, 0, 0.75, 0.5]) {
    const joints: IAutoMovieMotionHumanPosture["joints"] = { rightLowerArm: [10, 0, 0] };
    write(t, joints);
    // Half of the rising flexion lands on the ten degrees beneath.
    assert.ok(Math.abs(joints.rightLowerArm![0] - (10 + 10 * t)) < 1e-6, `t=${t}`);
  }
  assert.equal(reads, prepared);
});
