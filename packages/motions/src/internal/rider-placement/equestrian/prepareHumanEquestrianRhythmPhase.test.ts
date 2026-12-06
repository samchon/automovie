import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanEquestrianRhythmPhase } from "./prepareHumanEquestrianRhythmPhase";

describe("prepareHumanEquestrianRhythmPhase", () => {
  it("reads the share of the interval between adjacent touchdowns", () => {
    const phase = prepareHumanEquestrianRhythmPhase([1, 2, 4]);
    assert.equal(phase(1.5), 0.5);
    assert.equal(phase(3), 0.5);
    assert.equal(phase(3.5), 0.75);
  });

  it("restarts at each interior touchdown and rests outside the track", () => {
    const phase = prepareHumanEquestrianRhythmPhase([1, 2, 4]);
    assert.equal(phase(2), 0);
    assert.equal(phase(0.5), 0);
    assert.equal(phase(1), 0);
    assert.equal(phase(4), 0);
    assert.equal(phase(9), 0);
  });

  it("rests throughout a track of fewer than two touchdowns", () => {
    assert.equal(prepareHumanEquestrianRhythmPhase([2])(2.5), 0);
    assert.equal(prepareHumanEquestrianRhythmPhase([])(0), 0);
  });
});
