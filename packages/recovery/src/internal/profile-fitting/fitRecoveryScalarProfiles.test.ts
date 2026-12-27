import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryScalarProfilesFitting } from "@automovie/interface";

import { fitRecoveryScalarProfiles } from "./fitRecoveryScalarProfiles";

describe("fitRecoveryScalarProfiles", (): void => {
  type Sample = IAutoMovieRecoveryScalarProfilesFitting.ISamples[number];

  function sampled(stations: readonly number[], value: (yMm: number) => number): Sample[] {
    return stations.map((yMm: number): Sample => ({ yMm, values: [value(yMm)] }));
  }

  function linearSamples(): Sample[] {
    return sampled([0, 100, 200, 300], (yMm: number): number => 100 + yMm);
  }

  function close(actual: readonly number[], expected: readonly number[], tolerance: number): void {
    assert.equal(actual.length, expected.length);
    for (const [index, value] of expected.entries())
      assert.ok(Math.abs(actual[index]! - value) <= tolerance, `${actual[index]} vs ${value} at ${index}`);
  }

  test("fits the linear millimetre samples as one cubic in metres", (): void => {
    const fit = fitRecoveryScalarProfiles(linearSamples(), 1, 1e-10);
    assert.equal(fit.spans.length, 1);
    close(fit.spans[0]!.interval, [0, 0.3], 1e-12);
    // A linear cubic divides its start-to-end value into thirds.
    close(fit.spans[0]!.profiles[0]!, [0.1, 0.2, 0.3, 0.4], 1e-12);
  });

  test("reproduces a cubic across two continuous spans", (): void => {
    // f = (y / 100)^3 over 0..400 mm is 64 t^3 in the chart; over [0.5, 1] that is 8 (1 + s)^3.
    const fit = fitRecoveryScalarProfiles(
      sampled([0, 50, 100, 150, 200, 250, 300, 350, 400], (yMm: number): number => (yMm / 100) ** 3),
      2,
      1e-10,
    );
    assert.equal(fit.spans.length, 2);
    close(fit.spans[0]!.interval, [0, 0.2], 1e-12);
    close(fit.spans[1]!.interval, [0.2, 0.4], 1e-12);
    close(fit.spans[0]!.profiles[0]!, [0, 0, 0, 0.008], 1e-12);
    close(fit.spans[1]!.profiles[0]!, [0.008, 0.016, 0.032, 0.064], 1e-12);
    assert.equal(fit.spans[1]!.profiles[0]![0], fit.spans[0]!.profiles[0]![3]);
    assert.equal(fit.spans[1]!.interval[0], fit.spans[0]!.interval[1]);
    assert.ok(fit.rankRatio > 0 && fit.rankRatio <= 1);
  });

  test("fits every field of a row on its own profile", (): void => {
    const fit = fitRecoveryScalarProfiles(
      [0, 100, 200, 300].map((yMm: number): Sample => ({ yMm, values: [yMm, 300 - yMm] })),
      1,
      1e-10,
    );
    close(fit.spans[0]!.profiles[0]!, [0, 0.1, 0.2, 0.3], 1e-12);
    close(fit.spans[0]!.profiles[1]!, [0.3, 0.2, 0.1, 0], 1e-12);
  });

  test("fits one span, or up to the common condition, where the policy has no meaning", (): void => {
    const plain = fitRecoveryScalarProfiles(linearSamples(), 1, 1e-10);
    for (const [spans, ratio, path] of [
      [0, 1e-10, "$policy.spans"],
      [1.5, 1e-10, "$policy.spans"],
      [1, 1, "$policy.minimumRankRatio"],
      [1, 0, "$policy.minimumRankRatio"],
    ] as const) {
      const { findings, ...rest } = fitRecoveryScalarProfiles(linearSamples(), spans, ratio);
      assert.deepEqual(rest, plain);
      assert.deepEqual(findings?.map((finding) => finding.path), [path]);
    }
  });

  test("refuses invalid rows, support and charts", (): void => {
    const outsideChart: Sample[] = linearSamples();
    outsideChart[1] = { yMm: -1, values: [200] };
    const invalid: readonly [Sample[], number, number, RegExp | { termination: string }][] = [
      [[], 1, 1e-10, /Complete scalar profile rows required/u],
      [[...linearSamples(), { yMm: 400, values: [1, 2] }], 1, 1e-10, /Complete scalar profile rows required/u],
      [linearSamples().slice(1), 1, 1e-10, { termination: "missingEvidence" }],
      [sampled([0, 0, 0, 0], (): number => 1), 1, 1e-10, /invalid-fit-chart/u],
      [outsideChart, 1, 1e-10, /invalid-fit-chart/u],
    ];
    for (const [samples, spans, rank, diagnostic] of invalid)
      assert.throws(() => fitRecoveryScalarProfiles(samples, spans, rank), diagnostic);
  });

  test("keeps the common rank and independent controls through uneven knot steps", (): void => {
    const stations: number[] = [0, 5, 15, 20, 27, 39, 46, 57, 60, 65, 73, 80, 98];
    const samples: Sample[] = stations.map((yMm: number): Sample => ({
      yMm,
      values: [yMm, 30, 0, -yMm * yMm, yMm % 7],
    }));
    const batch = fitRecoveryScalarProfiles(samples, 5, 1e-10);
    for (let field: number = 0; field < 5; field++) {
      const single = fitRecoveryScalarProfiles(
        samples.map(({ yMm, values }: Sample): Sample => ({
          yMm,
          values: [values[field]!],
        })),
        5,
        1e-10,
      );
      assert.equal(batch.rankRatio, single.rankRatio);
      for (const [index, span] of single.spans.entries()) {
        assert.deepEqual(batch.spans[index]!.interval, span.interval);
        assert.deepEqual(batch.spans[index]!.profiles[field], span.profiles[0]);
      }
    }
  });

  test("refuses a fit whose spline columns fall below the admitted rank ratio", (): void => {
    assert.throws(
      () => fitRecoveryScalarProfiles(linearSamples(), 1, 0.999),
      { termination: "singular" },
    );
  });
});
