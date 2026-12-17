import { nclose } from "@automovie/config";
import type { IAutoMovieMotionClock } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { motionClock } from "./motionClock";
import { prepareMotionClock } from "./prepareMotionClock";

/**
 * `prepareMotionClock` resolves a window's instants once and reads it through
 * the clock it is given: the uniform share clamped to the window and its
 * minimum-jerk progress.
 *
 * An 8 s clock names `open` at 2 s and `close` at 6 s.
 *
 * Scenarios:
 *
 * 1. The factory clock's fixed timing gives a quarter share at 3 s and the
 *    quintic's 53/512; an authored clock's own `linear` and `ratio` replace
 *    both.
 * 2. Queried before, after and inside the window in nonchronological order, the
 *    share clamps and the progress follows `u³(10 − 15u + 6u²)`, its velocity
 *    `30u²(1 − u)²` over the window's length.
 * 3. Equal endpoints switch to the closed state at their shared instant.
 */
describe("prepareMotionClock", (): void => {
  const open: number = 2;
  const close: number = 6;
  const clock: IAutoMovieMotionClock = motionClock(8, [
    { name: "open", time: open },
    { name: "peak", time: 4 },
    { name: "close", time: close },
  ]);

  test("reads the factory clock's fixed timing or an authored clock's own law", (): void => {
    const fixed: ReturnType<typeof prepareMotionClock> = prepareMotionClock(clock, "open", "close");
    assert.ok(nclose(fixed.linear(3), 0.25, 0), "the fixed share");
    assert.ok(nclose(fixed.progress(3), 53 / 512, 0), "the fixed progress");
    const bindings: string[] = [];
    const source: Pick<IAutoMovieMotionClock, "linear" | "ratio"> = {
      linear(start: string, end: string): (t: number) => number {
        assert.equal(this, source);
        bindings.push(`linear ${start} ${end}`);
        return (): number => 0.75;
      },
      ratio(start: string, end: string): (t: number) => number {
        assert.equal(this, source);
        bindings.push(`ratio ${start} ${end}`);
        return (): number => 0.5;
      },
    };
    const custom: ReturnType<typeof prepareMotionClock> = prepareMotionClock(source, "open", "close");
    assert.deepEqual(bindings, ["linear open close", "ratio open close"]);
    for (const t of [3, 6, 2, 3]) {
      assert.equal(custom.linear(t), 0.75, "the authored share");
      assert.equal(custom.progress(t), 0.5, "the authored progress");
    }
    assert.equal(bindings.length, 2, "sampling reuses both readers");
  });

  test("clamps the share and eases minimum-jerk progress in any read order", (): void => {
    const window: ReturnType<typeof prepareMotionClock> = prepareMotionClock(clock, "open", "close");
    for (const t of [5, 1, 6, 3, 4, 8, 2, 3]) {
      const u: number = Math.min(1, Math.max(0, (t - open) / (close - open)));
      const progress: number = u ** 3 * (10 - 15 * u + 6 * u * u);
      assert.ok(nclose(window.linear(t), u, 1e-12), "clamped share at " + t);
      assert.ok(nclose(window.progress(t), progress, 1e-12), "progress at " + t);
      if (t === open || t === close) continue;
      const step: number = (close - open) * 1e-5;
      const slope: number =
        (window.progress(t + step) - window.progress(t - step)) / (2 * step);
      assert.ok(
        nclose(slope, (30 * u * u * (1 - u) ** 2) / (close - open), 1e-8),
        "minimum-jerk velocity at " + t,
      );
    }
  });

  test("closes a window of no length on its instant", (): void => {
    const point: ReturnType<typeof prepareMotionClock> = prepareMotionClock(clock, "open", "open");
    assert.deepEqual(
      [point.linear(open - 1), point.linear(open), point.linear(open + 1)],
      [0, 1, 1],
    );
  });
});
