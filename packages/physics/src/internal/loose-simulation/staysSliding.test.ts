import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { staysSliding } from "./staysSliding";

describe("staysSliding static-to-kinetic friction hysteresis", (): void => {
  const rule = { friction: 0.6, sliding: 0.3 };
  const normalY: readonly [number, number, number] = [0, 1, 0];

  test("gates static-to-kinetic transition strictly on squared tangential speed independent of normal velocity", (): void => {
    const least: number = 1;
    // Tangent speeds 0.5, 1.0, 2.0 with large normal speed 100 along Y -> false, false, true.
    assert.equal(staysSliding(rule, false, true, [0, 0, 0], [0.5, 100, 0], normalY, least), false);
    assert.equal(staysSliding(rule, false, true, [0, 0, 0], [1, 100, 0], normalY, least), false);
    assert.equal(staysSliding(rule, false, true, [0, 0, 0], [2, 100, 0], normalY, least), true);
    // Zero gravity / zero least threshold transitions on any strictly positive tangential speed.
    assert.equal(staysSliding(rule, false, true, [0, 0, 0], [0, 50, 0], normalY, 0), false);
    assert.equal(staysSliding(rule, false, true, [0, 0, 0], [1e-6, 50, 0], normalY, 0), true);
  });

  test("keeps kinetic friction on nonnegative tangential dot and releases on reversal, unsaturation, or equal coefficients", (): void => {
    // Previously sliding and saturated: continues on same or orthogonal tangent direction, stops on reversal.
    assert.equal(staysSliding(rule, true, true, [1, 10, 0], [0.1, -50, 0], normalY, 1), true);
    assert.equal(staysSliding(rule, true, true, [1, 10, 0], [0, -50, 0.2], normalY, 1), true);
    assert.equal(staysSliding(rule, true, true, [1, 10, 0], [-0.01, -50, 0], normalY, 1), false);
    // Unsaturation (`slips = false`) or equal static/kinetic friction (`sliding === friction`) always returns false.
    assert.equal(staysSliding(rule, true, false, [2, 0, 0], [2, 0, 0], normalY, 0), false);
    assert.equal(staysSliding(rule, false, false, [0, 0, 0], [5, 0, 0], normalY, 0), false);
    assert.equal(staysSliding({ friction: 0.4, sliding: 0.4 }, true, true, [2, 0, 0], [2, 0, 0], normalY, 0), false);
    assert.equal(staysSliding({ friction: 0.4, sliding: 0.4 }, false, true, [0, 0, 0], [5, 0, 0], normalY, 0), false);
  });
});
