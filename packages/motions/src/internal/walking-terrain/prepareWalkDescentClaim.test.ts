import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { WALK_DESCENT_START } from "./WALK_DESCENT_START";
import { prepareWalkDescentClaim } from "./prepareWalkDescentClaim";

describe("prepareWalkDescentClaim", () => {
  const end: number = 0.9;
  const plan = { end, need: 0.08, rate: 0, bend: 0 };

  test("matches from at START, reaches need at end via minimum-jerk, and yields actual at or after end", () => {
    const claim = prepareWalkDescentClaim(plan);
    assert.ok(Math.abs(claim(WALK_DESCENT_START, 0, 0.02) - 0.02) < 1e-12);
    const mid: number = (WALK_DESCENT_START + end) / 2;
    assert.ok(Math.abs(claim(mid, 0, 0.02) - 0.05) < 1e-12);
    assert.ok(Math.abs(claim(end - 1e-9, 0, 0.02) - 0.08) < 1e-6);
    assert.equal(claim(end, 0.03, 0.02), 0.03);
    assert.equal(claim(1, 0.01, 0.02), 0.01);
  });

  test("never drops below the actual leg claim at any progress ratio", () => {
    const claim = prepareWalkDescentClaim(plan);
    const mid: number = (WALK_DESCENT_START + end) / 2;
    assert.equal(claim(mid, 0.12, 0.02), 0.12);
  });

  test("carries positive terminal rate smoothly into end so the curve approaches need from below", () => {
    const zeroRate = prepareWalkDescentClaim({ end, need: 0.08, rate: 0, bend: 0 });
    const withRate = prepareWalkDescentClaim({ end, need: 0.08, rate: 0.4, bend: 0 });
    const mid: number = (WALK_DESCENT_START + end) / 2;
    assert.ok(withRate(mid, 0, 0) < zeroRate(mid, 0, 0));
  });
});
