import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareMixPreparedJoint } from "./prepareMixPreparedJoint";

test("binds the joint's blend frame once and mixes any weight without reading the rig again", async () => {
  const original: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let reads: number = 0;
  const body: IAutoMovieMotionHumanBody = {
    ...original,
    get bones(): IAutoMovieMotionHumanBody["bones"] {
      ++reads;
      return original.bones;
    },
    get skeleton(): IAutoMovieMotionHumanBody["skeleton"] {
      ++reads;
      return original.skeleton;
    },
  };
  const mix = prepareMixPreparedJoint(body, "rightLowerArm", true);
  const prepared: number = reads;
  const bent: readonly [number, number, number] = [40, 0, 0];
  const full = mix([0, 0, 0], bent, 1);
  // A full weight is the track's own angles, untouched.
  assert.equal(full, bent);
  const half = mix([0, 0, 0], bent, 0.5);
  // Halfway along a single flexion turn is half its angle.
  assert.ok(Math.abs(half[0] - 20) < 1e-6, JSON.stringify(half));
  assert.ok(Math.abs(half[1]) < 1e-6 && Math.abs(half[2]) < 1e-6, JSON.stringify(half));
  for (const weight of [0.25, 0.75, 0.5, 0.25]) {
    const mixed = mix(undefined, bent, weight);
    assert.ok(mixed[0] > 0 && mixed[0] < 40, `${weight}: ${mixed[0]}`);
  }
  const again = mix(undefined, bent, 0.5);
  assert.ok(again.every((angle: number, axis: number): boolean => Math.abs(angle - half[axis]!) < 1e-12));
  // Mixing reads neither the bones nor the skeleton again.
  assert.equal(reads, prepared);
});

test("passes the track's angles through when the joint does not mix", async () => {
  const original: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let reads: number = 0;
  const body: IAutoMovieMotionHumanBody = {
    ...original,
    get skeleton(): IAutoMovieMotionHumanBody["skeleton"] {
      ++reads;
      return original.skeleton;
    },
  };
  const mix = prepareMixPreparedJoint(body, "rightLowerArm", false);
  const angles: readonly [number, number, number] = [10, 5, -3];
  assert.equal(mix([1, 2, 3], angles, 0.3), angles);
  assert.equal(reads, 0);
});
