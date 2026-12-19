import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareWalkPace } from "./prepareWalkPace";

describe("prepareWalkPace", () => {
  const props = {
    speed: 1.3,
    ratio: 0.8,
    period: (t: number): number => t,
    longest: 0.7,
  } as const;

  test("a way too short to cruise keeps the pace's own cadence", () => {
    const pace = prepareWalkPace({ ...props, distance: 0.5, steps: 2 });
    // The opening ramp may lengthen the period; nothing quickens it.
    const own: number = props.longest / props.speed;
    assert.ok(
      pace.period >= own && pace.period < own * 1.01,
      `period ${pace.period}`,
    );
    assert.ok(Math.abs(pace.swing - props.ratio * pace.period) < 1e-12);
    assert.ok(Math.abs(pace.progress(pace.last) - 0.5) < 1e-9);
  });

  test("a way long enough to cruise holds the asked speed", () => {
    const pace = prepareWalkPace({ ...props, distance: 10, steps: 15 });
    assert.ok(
      Math.abs(pace.stride / pace.period - props.speed) < 0.01 * props.speed,
      `cruise ${pace.stride / pace.period}`,
    );
    assert.ok(Math.abs(pace.progress(pace.last) - 10) < 1e-9);
  });
});
