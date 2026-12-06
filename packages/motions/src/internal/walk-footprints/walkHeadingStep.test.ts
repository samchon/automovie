import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { walkHeadingStep } from "./walkHeadingStep";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} against ${expected}`);
}

test("holds the table's ends below its first and above its last amplitude", () => {
  assert.equal(walkHeadingStep(0), 73.54);
  assert.equal(walkHeadingStep(90), 73.54);
  assert.equal(walkHeadingStep(200), 95);
});

test("reads between rows on a straight line", () => {
  // Half way from (90, 73.54) to (135, 88.55).
  near(walkHeadingStep(112.5), 81.045);
  near(walkHeadingStep(135), 88.55);
  near(walkHeadingStep(157.5), 91.775);
});

test("reads a turn either way by its size", () => {
  near(walkHeadingStep(-112.5), walkHeadingStep(112.5));
  assert.equal(walkHeadingStep(-200), 95);
});
