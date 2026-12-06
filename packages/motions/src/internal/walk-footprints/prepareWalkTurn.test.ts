import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWalkTurn } from "./prepareWalkTurn";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} against ${expected}`);
}

test("rests at a knot whose neighbours share its heading", () => {
  // The knot at 1 s rests (the slopes 90 and 0 do not share a sign), so
  // [0, 1] is the Hermite cubic from rest to rest: 3u² − 2u³ of 90.
  const yawAt: (t: number) => number = prepareWalkTurn([
    { time: 0, yaw: 0 },
    { time: 1, yaw: 90 },
    { time: 2, yaw: 90 },
  ]);
  near(yawAt(0.25), 14.0625);
  near(yawAt(0.5), 45);
  near(yawAt(1.5), 90);
});

test("passes a knot at the weighted harmonic mean of its slopes", () => {
  // Fritsch and Butland 1984: slopes 90 and 90 °/s give rate 90 at 1 s. At
  // 1.5 s, u = 1/4 of a 2 s span ending at rest:
  // 0.84375·90 + 0.140625·2·90 + 0.15625·270 = 143.4375.
  const yawAt: (t: number) => number = prepareWalkTurn([
    { time: 0, yaw: 0 },
    { time: 1, yaw: 90 },
    { time: 3, yaw: 270 },
  ]);
  near(yawAt(1.5), 143.4375);
  assert.equal(yawAt(-1), 0);
  assert.equal(yawAt(5), 270);
});

test("steps at two knots sharing one second, the later from that second on", () => {
  const yawAt: (t: number) => number = prepareWalkTurn([
    { time: 0, yaw: 0 },
    { time: 1, yaw: 0 },
    { time: 1, yaw: 30 },
    { time: 2, yaw: 30 },
  ]);
  assert.equal(yawAt(1 - 1e-9), 0);
  assert.equal(yawAt(1), 30);
  assert.equal(yawAt(1.5), 30);
});
