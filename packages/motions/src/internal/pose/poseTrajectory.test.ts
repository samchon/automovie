import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { poseTrajectory } from "./poseTrajectory";

function near(actual: readonly number[], expected: readonly number[], tolerance: number): void {
  assert.equal(actual.length, expected.length);
  for (const [axis, value] of expected.entries())
    assert.ok(Math.abs(actual[axis]! - value) <= tolerance, `${actual} against ${expected}`);
}

function sample(t: number): readonly number[] {
  return [Math.sin(t), 2 * t];
}

test("reads the sampled curve within the given tolerance across its span", () => {
  const read: (t: number) => number[] = poseTrajectory({ start: 0, end: 2, sample, tolerance: 1e-4 });
  for (const t of [0, 0.37, 1, 1.5, 2]) near(read(t), sample(t), 1e-4);
});

test("passes through the curve at its marks and ends", () => {
  const read: (t: number) => number[] = poseTrajectory({ start: 0.5, end: 1.5, sample, tolerance: 1e-3, marks: [0.8] });
  for (const t of [0.5, 0.8, 1.5]) near(read(t), sample(t), 1e-12);
});
