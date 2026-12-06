import type { IAutoMovieMotionHumanSustainedForce, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sameForces } from "./sameForces";

function push(value: IAutoMovieVector3, start: number = 0, end: number = 2): IAutoMovieMotionHumanSustainedForce {
  return {
    kind: "sustained",
    subject: "b",
    at: { type: "region", region: "sternum" },
    start,
    end,
    force: { type: "constant", value },
  };
}

function ramp(scale: number, middle: number = 1): IAutoMovieMotionHumanSustainedForce {
  return {
    ...push({ x: 0, y: 0, z: 0 }),
    force: { type: "rule", read: (t: number): IAutoMovieVector3 => ({ x: scale * (t === middle ? 2 : t), y: 0, z: 0 }) },
  };
}

test("matches lists of the same forces on the same sites over the same windows", () => {
  assert.equal(sameForces([push({ x: 1, y: 0, z: 0 })], [push({ x: 1, y: 0, z: 0 })]), true);
  assert.equal(sameForces([], []), true);
});

test("tells apart another value, window, site, subject or count", () => {
  const a = push({ x: 1, y: 0, z: 0 });
  assert.equal(sameForces([a], [push({ x: 2, y: 0, z: 0 })]), false);
  assert.equal(sameForces([a], [push({ x: 1, y: 0, z: 0 }, 0, 3)]), false);
  assert.equal(sameForces([a], [{ ...a, at: { type: "region", region: "upperBack" } }]), false);
  assert.equal(sameForces([a], [{ ...a, subject: "c" }]), false);
  assert.equal(sameForces([a], [a, a]), false);
});

test("compares rules at the window's start, middle and end", () => {
  assert.equal(sameForces([ramp(1)], [ramp(1)]), true);
  // Two rules differing only at the middle second differ.
  assert.equal(sameForces([ramp(1)], [ramp(1, 1.5)]), false);
  assert.equal(sameForces([ramp(1)], [ramp(2)]), false);
});
