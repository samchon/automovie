import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieRecoveryProfileFitting } from "../index";

describe("AutoMovieRecoveryProfileFitting.fitScalarProfiles", () => {
  test("fits the linear millimetre samples as one cubic in metres", () => {
    const fit = AutoMovieRecoveryProfileFitting.fitScalarProfiles(
      linearSamples(),
      1,
      1e-10,
    );
    assert.equal(fit.spans.length, 1);
    const span = fit.spans[0]!;
    assert.ok(Math.abs(span.interval[0]) <= 1e-6);
    assert.ok(Math.abs(span.interval[1] - 0.3) <= 1e-6);

    // A linear cubic divides its start-to-end value into thirds.
    const expected: readonly number[] = [0.1, 0.2, 0.3, 0.4];
    const controls = span.profiles[0]!;
    assert.equal(controls.length, expected.length);
    for (const [index, value] of expected.entries())
      assert.ok(Math.abs(controls[index]! - value) <= 1e-12);
  });

  test("refuses invalid fit limits and a sample outside the physical chart", () => {
    const outsideChart: ScalarSample[] = linearSamples();
    outsideChart[1] = { yMm: -1, values: [200] };
    const invalid: readonly [ScalarSample[], number, number, RegExp][] = [
      [linearSamples(), 0, 1e-10, /invalid-fit-policy/],
      [linearSamples(), 1, 1, /invalid-fit-policy/],
      [outsideChart, 1, 1e-10, /invalid-fit-chart/],
    ];
    for (const [samples, spans, rank, diagnostic] of invalid)
      assert.throws(
        () =>
          AutoMovieRecoveryProfileFitting.fitScalarProfiles(samples, spans, rank),
        diagnostic,
      );
  });
});

describe("AutoMovieRecoveryProfileFitting.selectScalarIntervals", () => {
  test("retains the prioritized slabs that overlap the window by positive length", () => {
    const levels: readonly number[] = [0, 10, 20, 30];
    const priority: readonly number[] = [2, 0, 1];
    assert.deepEqual(
      AutoMovieRecoveryProfileFitting.selectScalarIntervals(levels, priority, {
        lowerMm: 5,
        upperMm: 15,
      }),
      {
        intervals: [0, 1],
        windowMm: [5, 15],
        wholeSlabBoundsMm: [0, 20],
        excludedIntervals: 1,
      },
    );
    assert.deepEqual(
      AutoMovieRecoveryProfileFitting.selectScalarIntervals(levels, priority, {
        lowerMm: 30,
        upperMm: 40,
      }).intervals,
      [],
    );
    assert.deepEqual(
      AutoMovieRecoveryProfileFitting.selectScalarIntervals(levels, priority)
        .intervals,
      [2, 0, 1],
    );
  });

  test("refuses unordered levels and invalid saved interval priorities", () => {
    const invalid: readonly [number[], number[], RegExp][] = [
      [[0, 10, 5], [0, 1], /Increasing scalar levels are required/],
      [[0, 10, 20], [0, 0], /complete saved-interval permutation/],
      [[0, 10, 20], [2, 1], /complete saved-interval permutation/],
    ];
    for (const [levels, priority, diagnostic] of invalid)
      assert.throws(
        () =>
          AutoMovieRecoveryProfileFitting.selectScalarIntervals(levels, priority),
        diagnostic,
      );
  });
});

interface ScalarSample {
  yMm: number;
  values: number[];
}

function linearSamples(): ScalarSample[] {
  return [0, 100, 200, 300].map(
    (yMm: number): ScalarSample => ({ yMm, values: [100 + yMm] }),
  );
}
