import type { IAutoMovieMotionHumanActionContext, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { measureHumanReferenceDistance } from "./measureHumanReferenceDistance";
import { scaleHumanReferenceArmOffset } from "./scaleHumanReferenceArmOffset";

let context: IAutoMovieMotionHumanActionContext;
/** The performer's arm length, metres. */
let arm: number;
before(async (): Promise<void> => {
  context = motionActionContext(await humanFixtureBody("m-average"), {});
  arm = measureHumanReferenceDistance(context, "arm", 1);
});

const SHARE: IAutoMovieVector3 = { x: 0.5, y: -0.25, z: 0.75 };

test("scales the share by the arm length, outward to the named side", () => {
  const left: IAutoMovieVector3 = scaleHumanReferenceArmOffset(context, "left", SHARE);
  assert.ok(Math.abs(left.x - 0.5 * arm) < 1e-12);
  assert.ok(Math.abs(left.y + 0.25 * arm) < 1e-12);
  assert.ok(Math.abs(left.z - 0.75 * arm) < 1e-12);
  const right: IAutoMovieVector3 = scaleHumanReferenceArmOffset(context, "right", SHARE);
  assert.equal(right.x, -left.x);
  assert.equal(right.y, left.y);
  assert.equal(right.z, left.z);
});

test("adds the radius outward before mirroring", () => {
  const left: IAutoMovieVector3 = scaleHumanReferenceArmOffset(context, "left", SHARE, 0.1);
  const right: IAutoMovieVector3 = scaleHumanReferenceArmOffset(context, "right", SHARE, 0.1);
  assert.ok(Math.abs(left.x - (0.5 * arm + 0.1)) < 1e-12);
  assert.equal(right.x, -left.x);
});
