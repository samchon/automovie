import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { preparePitch } from "./preparePitch";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} against ${expected}`);
}

test("pitches by the push at a full gap and not at all at none", () => {
  const pitch: (gap: number) => number = preparePitch(30, { leg: 0.9, full: 0.8 });
  near(pitch(0.8), 30);
  assert.equal(pitch(0), 0);
});

test("scales the push's sine by the leg's lengthening over a half gap", () => {
  // A 0.75 m leg lengthens by sqrt(l² + (g/2)²) - l: 0.1 m at the full 0.8 m
  // gap (0.85 - 0.75) and 0.0262087 m at 0.4 m, so the sine of 40° is scaled
  // by 0.262087 to 0.168467, a pitch of 9.6987°: well under half the push,
  // as the lengthening grows with the gap's square.
  const pitch: (gap: number) => number = preparePitch(40, { leg: 0.75, full: 0.8 });
  assert.ok(Math.abs(pitch(0.4) - 9.6987) <= 5e-4, `${pitch(0.4)}`);
});

test("holds the push past a full gap", () => {
  const pitch: (gap: number) => number = preparePitch(25, { leg: 0.9, full: 0.6 });
  near(pitch(1.2), 25);
});

test("keeps the push when no reach scales it", () => {
  assert.equal(preparePitch(20, undefined)(0.3), 20);
  assert.equal(preparePitch(20, { leg: 0.9, full: 0 })(0.3), 20);
});
