import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { spacecraftGlideClock } from "./spacecraftGlideClock";

test("travels across the rails with symmetric ramps around its constant-speed coast", () => {
  const clock = spacecraftGlideClock({ ramp: 2, coast: 4 });
  const path = clock.prepare(12);
  assert.equal(clock.catchAt, 6);
  assert.equal(clock.end, 8);
  // Twelve metres over six effective seconds gives two metres per second.
  // Each two-second ramp covers two metres at half the coast speed on average.
  assert.equal(path.rampDistance, 2);
  assert.deepEqual(
    [9, 1, 6, 4, -1, 7, 2].map((t) => path.sample(t)),
    [
      { time: 8, ratio: 1, travel: 12, open: 0 },
      { time: 1, ratio: 0, travel: 0.5, open: 0 },
      { time: 6, ratio: 1, travel: 10, open: 0 },
      { time: 4, ratio: 0.5, travel: 6, open: 1 },
      { time: 0, ratio: 0, travel: 0, open: 0 },
      { time: 7, ratio: 1, travel: 11.5, open: 0 },
      { time: 2, ratio: 0, travel: 2, open: 0 },
    ],
  );
});

test("refuses an empty phase, including one lost to rounding", () => {
  for (const phases of [
    { ramp: 0, coast: 4 },
    { ramp: 2, coast: 0 },
    { ramp: 2 ** 53, coast: 1 },
  ])
    assert.throws(
      () => spacecraftGlideClock(phases),
      (error: unknown): boolean => {
        assert.ok(error instanceof AutoMovieMotionHumanRefusal);
        assert.equal(error.kind, "parameter");
        assert.equal(error.axis, "clock");
        assert.deepEqual(error.value, phases);
        return true;
      },
    );
});
