import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePrecisionStrokeSpeed } from "./preparePrecisionStrokeSpeed";

describe("precision stroke peak speed", () => {
  it("finds the fastest continuous point and ignores a missing observation", () => {
    const sample = preparePrecisionStrokeSpeed(1 / 60);
    const peak = sample((second) => [
      { x: 3 * second, y: 4 * second, z: 0 },
      second === 0 ? { x: 100, y: 0, z: 0 } : undefined,
    ]);
    assert.ok(Math.abs(peak - 5) < 1e-10);
  });

  it("reads the partial final interval with its actual duration", () => {
    const duration = 1 / 160;
    const knot = 1 / 240;
    const peak = preparePrecisionStrokeSpeed(duration)((second) => [
      { x: 2 * second + 3 * Math.max(0, second - knot), y: 0, z: 0 },
    ]);
    assert.ok(Math.abs(peak - 5) < 1e-10);
  });
});
