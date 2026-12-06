import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePrehensionShape } from "./preparePrehensionShape";

describe("preparePrehensionShape", () => {
  const shapes = {
    entry: { leftIndexProximal: [0, 0, 0] as const },
    open: { leftIndexProximal: [-20, 10, 0] as const },
    closed: { leftIndexProximal: [60, 0, 5] as const },
  };
  const at = preparePrehensionShape(shapes, 0.6);

  test("holds the entry, the open pre-shape at the peak and the grasp at the end", () => {
    assert.deepEqual(at(0).leftIndexProximal, [0, 0, 0]);
    assert.deepEqual(at(0.6).leftIndexProximal, [-20, 10, 0]);
    assert.deepEqual(at(1).leftIndexProximal, [60, 0, 5]);
  });

  test("blends each phase on the minimum-jerk profile", () => {
    // The minimum-jerk share at half a phase is 0.5 (10/8 - 15/16 + 6/32).
    const opening = at(0.3).leftIndexProximal!;
    assert.ok(Math.abs(opening[0] + 10) < 1e-12);
    assert.ok(Math.abs(opening[1] - 5) < 1e-12);
    const closing = at(0.8).leftIndexProximal!;
    assert.ok(Math.abs(closing[0] - 20) < 1e-12);
    assert.ok(Math.abs(closing[2] - 2.5) < 1e-12);
    // A quarter of the opening phase: 10 u^3 - 15 u^4 + 6 u^5 at u = 1/4.
    const quarter: number = 10 / 64 - 15 / 256 + 6 / 1024;
    assert.ok(Math.abs(at(0.15).leftIndexProximal![0] + 20 * quarter) < 1e-12);
  });

  test("clamps shares outside the transport to its ends", () => {
    assert.deepEqual(at(-1).leftIndexProximal, [0, 0, 0]);
    assert.deepEqual(at(2).leftIndexProximal, [60, 0, 5]);
  });
});
