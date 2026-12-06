import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureStrikingReach } from "./measureStrikingReach";

test("measures the chord of two segments by the law of cosines at the joint's flexion", () => {
  // Straight (0 degrees) the segments add; at 90 degrees they form a right
  // angle's hypotenuse; at 180 degrees they fold back to their difference.
  assert.ok(Math.abs(measureStrikingReach(0.3, 0.25, 0) - 0.55) < 1e-12);
  assert.ok(Math.abs(measureStrikingReach(0.3, 0.4, 90) - 0.5) < 1e-12);
  assert.ok(Math.abs(measureStrikingReach(0.3, 0.25, 180) - 0.05) < 1e-9);
});

test("shortens monotonically as the joint flexes", () => {
  let last: number = Infinity;
  for (let flexion: number = 0; flexion <= 180; flexion += 15) {
    const reach: number = measureStrikingReach(0.3, 0.25, flexion);
    assert.ok(reach < last);
    last = reach;
  }
});
