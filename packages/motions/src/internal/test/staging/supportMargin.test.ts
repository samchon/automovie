import assert from "node:assert/strict";
import { test } from "vitest";

import { supportMargin } from "./supportMargin";

// First affected time in the original four-contact play (8de294a3d1c, #8517).
const CLOSING_START = 0.49893674073275546;

test("the four-hoof descent before release violates support even without fitting a load curve", () => {
  // Published centre and rate of the 640 kg rig, not the motion of its root.
  const a = { second: CLOSING_START, y: 1.2803687176397816, vy: 0.001717174481834086 };
  const mid = { second: 0.49946837036637773, y: 1.280364870, vy: -0.011797247207305205 };
  const b = { second: 0.5, y: 1.2803608225663543, vy: 0.0009208187027482556 };
  const whole = supportMargin(a, b, 9.81);
  assert(whole.height < -0.00000417 && whole.speed > 0);
  assert(supportMargin(a, mid, 9.81).speed < -0.008);
  assert(supportMargin(mid, b, 9.81).speed > 0);
  // The reversed observation passes the forward tests but would have
  // to decelerate faster than gravity to reach the recorded final speed.
  const reverse = supportMargin({ ...b, second: a.second, vy: -b.vy }, { ...a, second: b.second, vy: -a.vy }, 9.81);
  assert(reverse.height > 0 && reverse.speed > 0 && reverse.braking < -0.00000417);

  // Exact splits of a free fall and of uniform motion in zero gravity.
  for (const [gravity, first, middle, last] of [
    [8, { second: 0, y: 2, vy: 1 }, { second: 0.25, y: 2, vy: -1 }, { second: 0.5, y: 1.5, vy: -3 }],
    [0, { second: 0, y: 2, vy: 1 }, { second: 0.25, y: 2.25, vy: 1 }, { second: 0.5, y: 2.5, vy: 1 }],
  ] as const)
    for (const span of [supportMargin(first, middle, gravity), supportMargin(middle, last, gravity), supportMargin(first, last, gravity)]) {
      assert.equal(span.height, 0);
      assert.equal(span.braking, 0);
      assert.equal(span.speed, 0);
    }
});
