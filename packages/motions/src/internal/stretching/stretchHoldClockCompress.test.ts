import { motionClock } from "../phase-clock/motionClock";
import { stretchHoldClockCompress } from "./stretchHoldClockCompress";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("collapses the whole grid cells inside the hold onto the first one", () => {
  // Step 0.5: the hold [1.2, 3.1] holds the whole cells from 1.5 to 3, so
  // 1.5 s are removed and every later second reads 1.5 s earlier.
  const held = stretchHoldClockCompress(
    motionClock(4.6, [
      { name: "reachEnd", time: 1.2 },
      { name: "release", time: 3.1 },
      { name: "lowered", time: 3.85 },
    ]),
    0.5,
  )!;
  assert.equal(held.start, 1.5);
  assert.equal(held.end, 3);
  for (const [t, expected] of [
    [0, 0],
    [1.2, 1.2],
    [1.5, 1.5],
    [2.25, 1.5],
    [3, 1.5],
    [3.1, 3.1 - 1.5],
    [4.6, 4.6 - 1.5],
  ] as const)
    assert.equal(held.collapse(t), expected, `${t}`);
  assert.equal(held.clock.end, 4.6 - 1.5);
  assert.equal(held.clock.time("reachEnd"), 1.2);
  assert.equal(held.clock.time("release"), 3.1 - 1.5);
  assert.equal(held.clock.time("lowered"), 3.85 - 1.5);
});

test("is continuous and never runs backward across both grid seams", () => {
  const held = stretchHoldClockCompress(
    motionClock(10, [
      { name: "reachEnd", time: 2.01 },
      { name: "release", time: 7.99 },
    ]),
    0.25,
  )!;
  let previous: number = -Infinity;
  for (let k: number = 0; k <= 1000; ++k) {
    const t: number = k / 100;
    const read: number = held.collapse(t);
    assert.ok(read >= previous, `${t}`);
    previous = read;
  }
  // Left and right limits agree at both seams.
  assert.ok(Math.abs(held.collapse(held.start - 1e-12) - held.start) < 1e-11);
  assert.ok(Math.abs(held.collapse(held.end + 1e-12) - held.start) < 1e-11);
});

test("refuses a hold that contains no whole grid interval", () => {
  for (const [reachEnd, release] of [
    // ceil(2.4) = 3 > floor(2.8) = 2: no grid second inside.
    [1.2, 1.4],
    // ceil(2) = 2 = floor(2.8): one grid second, no whole interval.
    [1, 1.4],
    // An instantaneous hold.
    [2, 2],
  ] as const)
    assert.equal(
      stretchHoldClockCompress(
        motionClock(3, [
          { name: "reachEnd", time: reachEnd },
          { name: "release", time: release },
        ]),
        0.5,
      ),
      undefined,
      `${reachEnd}..${release}`,
    );
});

test("admits a hold of exactly one whole grid interval", () => {
  const held = stretchHoldClockCompress(
    motionClock(3, [
      { name: "reachEnd", time: 1 },
      { name: "release", time: 1.5 },
    ]),
    0.5,
  )!;
  assert.equal(held.start, 1);
  assert.equal(held.end, 1.5);
  assert.equal(held.clock.end, 2.5);
});
