import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { preparePrecisionStrokePeak } from "./preparePrecisionStrokePeak";

function armPosture(
  x?: number,
  y: number = 1,
  z: number = 0,
): IAutoMovieMotionHumanPosture {
  return {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs:
      x === undefined
        ? {}
        : {
            rightArm: {
              point: { x, y, z },
              bend: { x: 0.2, y: 0.8, z: -0.2 },
            },
          },
  };
}

describe("preparePrecisionStrokePeak", () => {
  test("measures the peak Euclidean speed of a minimum-jerk arm goal and returns zero when the limb has no goal", () => {
    const readPeak = preparePrecisionStrokePeak(1);

    // Minimum-jerk travel of L = 0.8 m in T = 1 s peaks at 1.875 * L / T = 1.5 m/s at t = 0.5 s.
    const minimumJerk = (t: number): IAutoMovieMotionHumanPosture => {
      const u: number = Math.min(1, Math.max(0, t));
      const s: number = 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
      return armPosture(0.8 * s);
    };
    const peak: number = readPeak(minimumJerk, "rightArm");
    assert.ok(Math.abs(peak - 1.5) <= 0.02);
    assert.equal(readPeak(minimumJerk, "leftArm"), 0);
    assert.equal(readPeak(() => armPosture(undefined), "rightArm"), 0);
  });
});
