import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryImageFeaturesExtraction, IAutoMovieRecoveryImageFeaturesMatching } from "@automovie/interface";

import { matchRecoveryImageFeatures } from "./matchRecoveryImageFeatures";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("matchRecoveryImageFeatures", (): void => {
  test("reads each descriptor pair once and decides the two ratio tests independently", () => {
    const a = feature([0], 3);
    const b = feature([1.5], 4);
    let reads = 0;
    for (const point of [a, b])
      point.descriptor = new Proxy(point.descriptor, {
        get(target, name) {
          if (name === "0") ++reads;
          return Reflect.get(target, name);
        },
      });
    const reverse: IAutoMovieRecoveryImageFeaturesMatching.IResult = [];
    const forward = requireRecoveryValue(matchRecoveryImageFeatures(
      of([a, b]), of([feature([1], 7), feature([5], 8)]), 0.5, 4, undefined, undefined, reverse,
    ));
    // The closest pair is (1.5, 1). Its two ratios are 1/7 and
    // exactly 1/2. Equality is not a pass in the opposite direction.
    assert.equal(reads, 4);
    assert.deepEqual(forward.map(({ first, second }) => [first, second]), [[[4, 0], [7, 0]]]);
    assert.deepEqual(reverse, []);
  });

  test("skips the descriptor tail once neither runner-up can improve", (): void => {
    const last: IAutoMovieRecoveryImageFeaturesExtraction.IResultPoint = located(4, 4, 0);
    let tails: number = 0;
    last.descriptor = new Proxy(last.descriptor, {
      get(target: Float64Array, key: string | symbol): unknown {
        if (key === "127") ++tails;
        return Reflect.get(target, key);
      },
    });
    // Orthogonal unit vectors tie at squared distance two. Only the last
    // pair has both runner-up distances available before comparison.
    const matches: IAutoMovieRecoveryImageFeaturesMatching.IResult =
      requireRecoveryValue(matchRecoveryImageFeatures(
        of([located(0, 0, 0), located(1, 1, 0), last]),
        of([located(2, 2, 0), located(3, 3, 0), located(5, 5, 0)]),
        0.8,
        9,
      ));
    assert.deepEqual(matches, []);
    assert.equal(tails, 2);
  });

  test("retains a nearest tie even when the other direction has two exact matches", (): void => {
    const axes: IAutoMovieRecoveryImageFeaturesExtraction.IResultPoint[] =
      [located(1, 1, 0), located(4, 4, 0), located(0, 0, 0)];
    const repeated: IAutoMovieRecoveryImageFeaturesExtraction.IResultPoint[] =
      [located(0, 5, 0), located(0, 6, 0), feature([0.5, 0.5, 0.5, 0.5], 7)];
    // The last descriptor ties axes 1 and 0 at distance one. Missing the
    // final pair would admit axis 1 at a distance ratio of 1 / sqrt(2).
    assert.deepEqual(requireRecoveryValue(matchRecoveryImageFeatures(of(axes), of(repeated), 0.8, 9)), []);
    assert.deepEqual(requireRecoveryValue(matchRecoveryImageFeatures(of(repeated), of(axes), 0.8, 9)), []);
  });

  test("keeps unique reciprocal choices in first-image order and refuses the exact workload cap overrun", (): void => {
    const left = [feature([1], 5), feature([0, 1], 7), feature([0, 0, 1], 9)];
    const right = [feature([0, 1], 10), feature([1], 12), feature([0, 0, 0, 1], 14)];
    assert.deepEqual(requireRecoveryValue(matchRecoveryImageFeatures(of(left), of(right), 0.75, 9)), [
      { firstIndex: 0, secondIndex: 1, first: [5, 0], second: [12, 0], squaredDescriptorDistance: 0, descriptorDistanceRatio: 0 },
      { firstIndex: 1, secondIndex: 0, first: [7, 0], second: [10, 0], squaredDescriptorDistance: 0, descriptorDistanceRatio: 0 },
    ]);
    assertBudget(matchRecoveryImageFeatures(of(left), of(right), 0.75, 8), 9);
    assert.deepEqual(requireRecoveryValue(matchRecoveryImageFeatures(of(left), of(right.slice(0, 1)), 0.75, 0)), []);
  });

  test("treats exactly half the alternative distance as equality at the strict ratio gate", (): void => {
    const left = [feature([1], 1)];
    const right = [feature([0.75, 0.5, 0.25, 0.25, 0.25], 2), feature([0, 1], 3)];
    // Both descriptors are unit length, with query inner products 3/4 and 0.
    assert.deepEqual(requireRecoveryValue(matchRecoveryImageFeatures(of(left), of(right), 0.5, 2)), []);
    assert.deepEqual(requireRecoveryValue(matchRecoveryImageFeatures(of(left), of(right), 0.51, 2)), [{
      firstIndex: 0, secondIndex: 0, first: [1, 0], second: [2, 0],
      squaredDescriptorDistance: 0.5, descriptorDistanceRatio: 0.5,
    }]);
  });

  test("selects reciprocal nearest descriptors under exact comparison limits", (): void => {
    const first = [located(0, 10, 20), located(1, 30, 40)];
    const second = [located(1, 31, 41), located(0, 11, 21)];
    const matches: IAutoMovieRecoveryImageFeaturesMatching.IResult =
      requireRecoveryValue(matchRecoveryImageFeatures(of(first), of(second), 0.8, 100));
    assert.deepEqual(
      matches.map((match) => [match.firstIndex, match.secondIndex]),
      [[0, 1], [1, 0]],
      "first crosses to second",
    );
    assert.deepEqual(matches[0]!.second, [11, 21], "pixel points");
    assert.equal(matches[0]!.squaredDescriptorDistance, 0, "exact descriptors");
    assert.equal(matches[0]!.descriptorDistanceRatio, 0, "exact descriptors");
    assert.deepEqual(
      requireRecoveryValue(matchRecoveryImageFeatures(of(first), of([located(0, 11, 21), located(0, 12, 22)]), 0.8, 100)),
      [],
      "repeated descriptors match nothing",
    );
    assertBudget(matchRecoveryImageFeatures(of(first), of(second), 0.8, 3), 4);
    assert.deepEqual(requireRecoveryValue(matchRecoveryImageFeatures(of(first), of(first.slice(0, 1)), 0.8, 0)), [], "singleton target");
    assert.deepEqual(
      requireRecoveryValue(matchRecoveryImageFeatures(of(first.slice(0, 1)), of(second), 0.8, 2)).map(
        (match: IAutoMovieRecoveryImageFeaturesMatching.IResult[number]): number[] => [match.firstIndex, match.secondIndex],
      ),
      [[0, 1]],
      "one source and two targets retain the best ranked pair",
    );
    assertBudget(matchRecoveryImageFeatures(of(first.slice(0, 1)), of(second), 0.8, 1), 2);
  });

  test("compares descriptors of any length in full", (): void => {
    function plain(descriptor: number[], x: number): IAutoMovieRecoveryImageFeaturesExtraction.IResultPoint {
      return { ...located(0, x, 0), descriptor: Float64Array.from(descriptor) };
    }
    // The first four components agree everywhere; only the fifth tells the
    // features apart.
    const [match] = requireRecoveryValue(matchRecoveryImageFeatures(
      of([plain([1, 0, 0, 0, 3], 4)]),
      of([plain([1, 0, 0, 0, 1], 5), plain([1, 0, 0, 0, 4], 6)]),
      0.8,
      2,
    ));
    assert.equal(match?.secondIndex, 1);
    assert.equal(match?.squaredDescriptorDistance, 1);
    assert.equal(match?.descriptorDistanceRatio, 0.5);
  });

  test("refuses the features of two extractors by name", (): void => {
    const result: ReturnType<typeof matchRecoveryImageFeatures> = matchRecoveryImageFeatures(
      of([located(0, 1, 1)]), { extractor: "learned-v2", points: [located(0, 1, 1), located(1, 2, 2)] }, 0.8, 9,
    );
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.kind, "admission");
    assert.equal(result.errors[0]?.path, "$input.second.extractor");
    assert.equal(result.errors[0]?.value, "learned-v2");
  });

  test("refuses NaN, non-positive, or above-one ratios and non-integer or NaN budgets", (): void => {
    const first = of([located(0, 1, 1), located(1, 2, 2)]);
    const second = of([located(0, 3, 3), located(1, 4, 4)]);
    for (const badRatio of [Number.NaN, 0, -0.5, 1.01, Infinity]) {
      const refused = matchRecoveryImageFeatures(first, second, badRatio, 10);
      assert.ok(!refused.success);
      assert.equal(refused.value, null);
      assert.equal(refused.errors[0]?.kind, "admission");
      assert.equal(refused.errors[0]?.path, "$input.ratio");
    }
    for (const badBudget of [Number.NaN, -1, 1.5, Infinity]) {
      const refused = matchRecoveryImageFeatures(first, second, 0.8, badBudget);
      assert.ok(!refused.success);
      assert.equal(refused.value, null);
      assert.equal(refused.errors[0]?.kind, "admission");
      assert.equal(refused.errors[0]?.path, "$input.maxPairs");
    }
  });
});

/** One comparison short leaves the search undecided before producing any correspondence. */
function assertBudget(result: ReturnType<typeof matchRecoveryImageFeatures>, required: number): void {
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.equal(result.errors[0]?.kind, "undecided");
  assert.equal(result.errors[0]?.path, "$input.maxPairs");
  assert.deepEqual(result.errors[0]?.value, {
    termination: "exhausted",
    required,
    limit: required - 1,
    unit: "pairs",
  });
  assert.match(result.errors[0]!.reason, /descriptor pair budget exhausted/u);
}

/** A population of one extractor. */
function of(
  points: IAutoMovieRecoveryImageFeaturesExtraction.IResultPoint[],
): Pick<IAutoMovieRecoveryImageFeaturesExtraction.IResult, "extractor" | "points"> {
  return { extractor: "analytic", points };
}

/** A feature at a pixel whose descriptor is one unit channel. */
function located(channel: number, x: number, y: number): IAutoMovieRecoveryImageFeaturesExtraction.IResultPoint {
  const descriptor: Float64Array = new Float64Array(128);
  descriptor[channel] = 1;
  return { point: [x, y], scale: 1, orientationRadians: 0, response: 1, descriptor };
}

function feature(coefficients: readonly number[], x: number): IAutoMovieRecoveryImageFeaturesExtraction.IResultPoint {
  const descriptor: Float64Array = new Float64Array(128);
  descriptor.set(coefficients);
  return { point: [x, 0], scale: 1, orientationRadians: 0, response: 1, descriptor };
}
