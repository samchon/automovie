import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanFrame, IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanFrameLerp } from "./prepareHumanFrameLerp";

/** A frame at (10, 0, 20) turned a quarter turn: local +x faces world -z. */
const FRAME: IAutoMovieMotionHumanFrame = { origin: { x: 10, y: 0, z: 20 }, yaw: 90 };
const FROM: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const TO: IAutoMovieVector3 = { x: 2, y: 1.5, z: 0 };

/** Whether two vectors agree to 1e-12. */
function near(got: IAutoMovieVector3, expected: IAutoMovieVector3): boolean {
  return (
    Math.abs(got.x - expected.x) < 1e-12 &&
    Math.abs(got.y - expected.y) < 1e-12 &&
    Math.abs(got.z - expected.z) < 1e-12
  );
}

test("interpolates the local points and places them in the frame", () => {
  const lerp = prepareHumanFrameLerp(FRAME, FROM, TO);
  assert.ok(near(lerp(0), { x: 10, y: 1, z: 20 }));
  assert.ok(near(lerp(0.5), { x: 10, y: 1.25, z: 19 }), JSON.stringify(lerp(0.5)));
  assert.ok(near(lerp(1), { x: 10, y: 1.5, z: 18 }));
});

test("places the turned point about another origin and lifts it", () => {
  const lerp = prepareHumanFrameLerp(FRAME, FROM, TO);
  assert.ok(near(lerp(1, { x: 0, y: 2, z: 0 }), { x: 0, y: 3.5, z: -2 }));
  assert.ok(near(lerp(1, undefined, 0.25), { x: 10, y: 1.75, z: 18 }));
});

test("keeps the frame it was prepared with", () => {
  const frame: IAutoMovieMotionHumanFrame = { origin: { x: 0, y: 0, z: 0 }, yaw: 0 };
  const lerp = prepareHumanFrameLerp(frame, FROM, TO);
  frame.origin.x = 100;
  frame.yaw = 45;
  assert.ok(near(lerp(1), TO));
});

test("keeps the endpoints it was prepared with and a new preparation takes the change", () => {
  const from: IAutoMovieVector3 = { ...FROM };
  const to: IAutoMovieVector3 = { ...TO };
  const lerp = prepareHumanFrameLerp(FRAME, from, to);
  from.y = 5;
  to.x = 9;
  assert.ok(near(lerp(0), { x: 10, y: 1, z: 20 }));
  assert.ok(near(lerp(1), { x: 10, y: 1.5, z: 18 }));
  // Quarter turn: local +x of 9 lands at world z = 20 - 9.
  assert.ok(near(prepareHumanFrameLerp(FRAME, from, to)(1), { x: 10, y: 1.5, z: 11 }));
});
