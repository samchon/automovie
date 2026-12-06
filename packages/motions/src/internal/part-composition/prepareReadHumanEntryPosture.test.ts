import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareReadHumanEntryPosture } from "./prepareReadHumanEntryPosture";

/** The segment starts at 3 s and lasts 2 s. */
const OFFSET: number = 3;
const END: number = 2;

let body: IAutoMovieMotionHumanBody;
let rest: IAutoMovieMotionHumanPosture;
/** The base walks its root along +x at 1 m/s. */
let base: IAutoMovieMotionHumanPreparedPosture;
before(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
  rest = motionActionContext(body, {}).entry.posture;
  base = {
    type: "posture",
    name: "base",
    start: 0,
    end: END,
    slot: 0,
    over: false,
    channels: ["root"],
    driven: ["root"],
    read: (t: number): IAutoMovieMotionHumanPosture => ({
      ...rest,
      root: { ...rest.root, x: rest.root.x + t },
    }),
  };
});

/** A joint held at fixed clinical angles over the segment's second second. */
function held(
  bone: "head" | "leftHand",
  flexion: number,
): IAutoMovieMotionHumanPreparedJoint {
  return prepareHumanJointTrack({
    start: 1,
    end: END,
    bone,
    blend: "replace",
    angles: [
      { type: "stop", time: 1, value: { x: flexion, y: 0, z: 0 } },
      { type: "stop", time: END, value: { x: flexion, y: 0, z: 0 } },
    ],
  });
}

/** The entry reader over the tracks, the base among them. */
function reader(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
): (t: number) => IAutoMovieMotionHumanPosture {
  return prepareReadHumanEntryPosture(
    body,
    { motion: { ...preparedMotion.of([...tracks]), end: END }, offset: OFFSET },
    base,
  );
}

/** Whether a joint's angles are close to the expected triple. */
function near(got: readonly number[] | undefined, expected: readonly number[]): boolean {
  return got !== undefined && got.every((v: number, i: number): boolean => Math.abs(v - expected[i]!) < 1e-9);
}

test("reads the base on the film clock, clamped to the segment", () => {
  const read = reader([base]);
  assert.equal(read(OFFSET + 0.5).root.x, rest.root.x + 0.5);
  assert.equal(read(OFFSET - 1).root.x, rest.root.x);
  assert.equal(read(OFFSET + END + 4).root.x, rest.root.x + END);
});

test("lays a later joint over the base while it is active and holds it past the end", () => {
  const read = reader([base, held("head", 10)]);
  // Before the head track opens, the base passes through untouched.
  assert.deepEqual(read(OFFSET + 0.5).joints, rest.joints);
  const during: IAutoMovieMotionHumanPosture = read(OFFSET + 1.5);
  assert.ok(near(during.joints.head, [10, 0, 0]), `${during.joints.head}`);
  assert.equal(during.root.x, rest.root.x + 1.5);
  // The track ends with the segment, so it keeps writing after it.
  assert.ok(near(read(OFFSET + END + 4).joints.head, [10, 0, 0]));
});

test("skips an entered joint listed before the base and keeps one listed after it", () => {
  const entered: IAutoMovieMotionHumanPreparedJoint = { ...held("leftHand", 30), entered: true };
  assert.deepEqual(
    reader([entered, base])(OFFSET + 1.5).joints.leftHand,
    rest.joints.leftHand,
  );
  assert.ok(near(reader([base, entered])(OFFSET + 1.5).joints.leftHand, [30, 0, 0]));
});
