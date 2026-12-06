import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanEquestrianRhythmStride } from "./prepareHumanEquestrianRhythmStride";

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-12;

describe("prepareHumanEquestrianRhythmStride", () => {
  it("rests at each touchdown and at zero weight", () => {
    for (const gait of ["walk", "trot", "canter", "gallop"] as const) {
      const stride = prepareHumanEquestrianRhythmStride(gait, "left");
      for (const phase of [0, 1]) {
        const r = stride(phase, 1);
        assert.ok(close(r.pitch, 0) && close(r.roll, 0), gait);
      }
      const still = stride(0.3, 0);
      assert.ok(close(still.pitch, 0) && close(still.roll, 0), gait);
    }
  });

  it("rolls only in the three-beat and four-beat rocking gaits, mirrored by the lead", () => {
    assert.equal(prepareHumanEquestrianRhythmStride("trot", "left")(0.3, 1).roll, 0);
    const left = prepareHumanEquestrianRhythmStride("canter", "left")(0.3, 1);
    const right = prepareHumanEquestrianRhythmStride("canter", "right")(0.3, 1);
    assert.ok(left.roll !== 0);
    assert.equal(right.roll, -left.roll);
    assert.equal(right.pitch, left.pitch);
  });

  it("pitches twice per stride in the trot and once in the canter", () => {
    // sin(f 2 pi p)(1 - cos 2 pi p): the trot's pitch vanishes at mid-stride.
    assert.ok(close(prepareHumanEquestrianRhythmStride("trot", "left")(0.5, 1).pitch, 0));
    // Canter at phase 1/4: sin(pi/2) * (1 - 0) * 2.5.
    assert.ok(close(prepareHumanEquestrianRhythmStride("canter", "left")(0.25, 1).pitch, 2.5));
  });

  it("scales linearly with the weight", () => {
    const stride = prepareHumanEquestrianRhythmStride("gallop", "left");
    const full = stride(0.2, 1);
    const half = stride(0.2, 0.5);
    assert.ok(close(half.pitch, full.pitch / 2) && close(half.roll, full.roll / 2));
  });
});
