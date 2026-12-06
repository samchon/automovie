import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanEquestrianRhythmJumping } from "./prepareHumanEquestrianRhythmJumping";

describe("prepareHumanEquestrianRhythmJumping", () => {
  const rise = prepareHumanEquestrianRhythmJumping([1, 2, 3, 5]);

  it("rests before the approach and after the recovery", () => {
    for (const t of [0, 1, 5, 6]) assert.equal(rise(t), 0, String(t));
  });

  it("holds the full rise from takeoff to landing", () => {
    for (const t of [2, 2.5, 3]) assert.equal(rise(t), 1, String(t));
  });

  it("rises and settles by the symmetric minimum-jerk share", () => {
    // 10u^3 - 15u^4 + 6u^5 at u = 1/2 is 1/2.
    assert.ok(Math.abs(rise(1.5) - 0.5) < 1e-12);
    assert.ok(Math.abs(rise(4) - 0.5) < 1e-12);
    assert.ok(rise(1.2) < rise(1.4) && rise(4.6) < rise(4.4));
  });

  it("never rises without a jump", () => {
    assert.equal(prepareHumanEquestrianRhythmJumping(undefined)(2.5), 0);
  });
});
