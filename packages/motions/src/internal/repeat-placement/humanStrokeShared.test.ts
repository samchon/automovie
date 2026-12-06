import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanStrokeShared } from "./humanStrokeShared";

test("humanStrokeShared lays equal cycles over the window at the nominal amplitude", () => {
  assert.deepEqual(humanStrokeShared({ count: 4, start: 1, end: 3 }), {
    bounds: [1, 1.5, 2, 2.5, 3],
    amplitudes: [1, 1, 1, 1],
    variations: [],
  });
});

test("humanStrokeShared shapes a sine-squared envelope at each cycle's middle", () => {
  const { amplitudes } = humanStrokeShared({ count: 2, start: 0, end: 1, envelope: "sine2" });
  assert.ok(Math.abs(amplitudes[0]! - 0.5) < 1e-15);
  assert.ok(Math.abs(amplitudes[1]! - 0.5) < 1e-15);
  const three = humanStrokeShared({ count: 3, start: 0, end: 1, envelope: "sine2" }).amplitudes;
  assert.equal(three[1], 1);
  assert.ok(Math.abs(three[0]! - three[2]!) < 1e-15);
});

test("humanStrokeShared refuses as the clock window does", () => {
  assert.throws(() => humanStrokeShared({ count: 2, start: 1, end: 1 }), AutoMovieMotionHumanRefusal);
});
