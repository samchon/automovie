import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IFixedSeatHarmonicHarmonic } from "./IFixedSeatHarmonicHarmonic";
import { prepareFixedSeatHarmonicBest } from "./prepareFixedSeatHarmonicBest";

const read = (f: IFixedSeatHarmonicHarmonic, t: number): number =>
  f.constant + f.cosine * Math.cos(t) + f.sine * Math.sin(t);
const worst = (l: IFixedSeatHarmonicHarmonic, r: IFixedSeatHarmonicHarmonic, t: number): number =>
  Math.max(read(l, t), read(r, t));

describe("prepareFixedSeatHarmonicBest", () => {
  it("finds the least of the greater harmonic within the range, no worse than a dense scan", () => {
    const half = 1.1;
    const best = prepareFixedSeatHarmonicBest(half);
    for (const [l, r] of [
      [{ constant: 2, cosine: -1, sine: 0.5 }, { constant: 2, cosine: -1, sine: -0.7 }],
      [{ constant: 0, cosine: 1, sine: 0 }, { constant: 0.5, cosine: 0, sine: 1 }],
      [{ constant: 1, cosine: 0, sine: 2 }, { constant: 1, cosine: 0, sine: 2 }],
    ] as const) {
      const t = best(l, r, 0);
      assert.ok(t >= -half && t <= half);
      let scan = Infinity;
      for (let i = 0; i <= 20000; ++i) scan = Math.min(scan, worst(l, r, -half + (2 * half * i) / 20000));
      assert.ok(worst(l, r, t) <= scan + 1e-12);
    }
  });

  it("lands on the crossing of two mirrored harmonics", () => {
    // sin t and -sin t cross at t = 0, where the greater is least.
    const t = prepareFixedSeatHarmonicBest(1)(
      { constant: 0, cosine: 0, sine: 1 },
      { constant: 0, cosine: 0, sine: -1 },
      0.5,
    );
    assert.ok(Math.abs(t) < 1e-12);
  });

  it("keeps the incoming turn on a tie", () => {
    const flat: IFixedSeatHarmonicHarmonic = { constant: 1, cosine: 0, sine: 0 };
    assert.equal(prepareFixedSeatHarmonicBest(1)(flat, flat, 0.3), 0.3);
  });
});
