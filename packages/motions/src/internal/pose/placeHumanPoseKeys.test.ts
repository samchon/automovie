import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { placeHumanPoseKeys } from "./placeHumanPoseKeys";

test("raises a world key by its lift in statures and keeps its attitude", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const key: IAutoMovieMotionHumanPose.IKey<"opening"> = {
    time: "opening",
    posture: { ...context.entry.posture, yaw: 30 },
    lift: 0.5,
  };
  const [placed] = requireMotionValue(placeHumanPoseKeys(context, { keys: [key] }, [0]));
  assert.ok(
    Math.abs(placed!.posture.root.y - (key.posture.root.y + 0.5 * body.measure.stature)) < 1e-9,
  );
  assert.equal(placed!.posture.root.x, key.posture.root.x);
  assert.equal(placed!.posture.yaw, 30);
});

test("states an entry key from the entered root and heading, keeping unnamed joints", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { at: { x: 2, y: 0, z: -1 }, yaw: 90 },
  );
  const entry = context.entry.posture;
  const key: IAutoMovieMotionHumanPose.IKey<"opening"> = {
    time: "opening",
    posture: {
      ...entry,
      root: { x: 0, y: 0, z: 1 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { head: [10, 0, 0] },
    },
    velocity: { x: 0, y: 0, z: 2 },
  };
  const [placed] = requireMotionValue(
    placeHumanPoseKeys(context, { keys: [key], frame: "entry" }, [0]),
  );
  // One metre forward of the entered root, along the entered heading.
  const offset = {
    x: placed!.posture.root.x - entry.root.x,
    y: placed!.posture.root.y - entry.root.y,
    z: placed!.posture.root.z - entry.root.z,
  };
  assert.ok(Math.abs(Math.hypot(offset.x, offset.z) - 1) < 1e-9);
  assert.ok(Math.abs(offset.y) < 1e-9);
  assert.ok(Math.abs(Math.abs(offset.x) - 1) < 1e-9);
  assert.ok(Math.abs(placed!.posture.yaw - entry.yaw) < 1e-6);
  // The velocity turns with the frame, along the same forward.
  assert.ok(Math.abs(placed!.velocity!.x - 2 * offset.x) < 1e-9);
  assert.ok(Math.abs(placed!.velocity!.z - 2 * offset.z) < 1e-9);
  assert.deepEqual(placed!.posture.joints.head, [10, 0, 0]);
  for (const [bone, angles] of Object.entries(entry.joints))
    if (bone !== "head")
      assert.deepEqual(
        placed!.posture.joints[bone as keyof typeof entry.joints],
        angles,
      );
});
