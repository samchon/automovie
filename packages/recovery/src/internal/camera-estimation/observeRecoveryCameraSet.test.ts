import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraSetObservation,
  IAutoMovieRecoveryImageFeatureExtractor,
} from "@automovie/interface";

import { createRecoveryMapInput } from "../test/recovery/createRecoveryMapInput";
import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { observeRecoveryCameraSet } from "./observeRecoveryCameraSet";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("observeRecoveryCameraSet", (): void => {
  const set: IAutoMovieRecoveryCameraMapInput = createRecoveryMapInput(1, 1);
  // Observes as many features as the view has columns, each unlike the others.
  const columns: IAutoMovieRecoveryImageFeatureExtractor = {
    id: "columns",
    length: 2,
    extract: ({ width }) => ({
      success: true,
      value: {
        extractor: "columns",
        points: Array.from({ length: width }, (_: unknown, at: number) => ({
          point: [at, 0] as [number, number],
          scale: 1,
          orientationRadians: 0,
          response: 1,
          descriptor: Float64Array.of(Math.cos(at), Math.sin(at)),
        })),
        rawResponses: width,
        validCandidates: width,
        selectedBeforeDescriptor: width,
        zeroDescriptors: 0,
      },
    }),
  };
  function viewAt(index: number, width: number): IAutoMovieRecoveryCameraMapInput["views"][number] {
    return { ...set.views[index], width, height: 1, rgb8: new Uint8Array(3 * width) };
  }
  const oneFirst = viewAt(0, 1);
  const oneSecond = viewAt(1, 1);
  const twoFirst = viewAt(0, 2);
  const twoSecond = viewAt(1, 2);
  const blank = viewAt(0, 0);
  const seedBudget = set.seedBudget;

  test("keeps completed views and pairs with only the comparisons already made", (): void => {
    const result: ReturnType<typeof observeRecoveryCameraSet> = observeRecoveryCameraSet(
      [twoFirst, twoSecond, viewAt(2, 2)],
      set.seedPolicy,
      seedBudget,
      24,
      (phase: string, completed: number): ReturnType<typeof recoveryCancellation> | undefined =>
        phase === "descriptor-matching" && completed === 1 ? recoveryCancellation(phase) : undefined,
      columns,
    );
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.path, "descriptor-matching");
    assert.equal(result.value?.features.length, 3);
    assert.equal(result.value?.pairs.length, 1);
    assert.deepEqual([result.value?.pairs[0]?.first, result.value?.pairs[0]?.second], [0, 1]);
    assert.equal(result.value?.descriptorComparisons, 8);
  });

  test("charges exactly the reciprocal descriptor comparisons of each feature pair", (): void => {
    type View = IAutoMovieRecoveryCameraMapInput["views"][number];
    const cases: [View, View, number[], number][] = [
      [oneFirst, oneSecond, [1, 1], 0],
      [oneFirst, twoSecond, [1, 2], 2],
      [twoFirst, oneSecond, [2, 1], 2],
      [twoFirst, twoSecond, [2, 2], 8],
      [blank, twoSecond, [0, 2], 0],
    ];
    for (const [first, second, counts, expected] of cases) {
      const phases: string[] = [];
      const result: IAutoMovieRecoveryCameraSetObservation = requireRecoveryValue(observeRecoveryCameraSet(
        [first, second],
        set.seedPolicy,
        seedBudget,
        Math.max(1, expected),
        (phase: string, completed: number, total: number): undefined => {
          phases.push(`${phase} ${completed}/${total}`);
        },
        columns,
      ));
      assert.deepEqual(
        [result.features.map((feature) => feature.points.length), result.descriptorComparisons, result.pairs.map((pair) => [pair.first, pair.second])],
        [[...counts], expected, [[0, 1]]],
        `${counts.join("/")} features`,
      );
      assert.deepEqual(phases, ["image-features 0/2", "image-features 1/2", "image-features 2/2", "descriptor-matching 0/1", "descriptor-matching 1/1"]);
      if (expected > 0) {
        const limited: ReturnType<typeof observeRecoveryCameraSet> = observeRecoveryCameraSet(
          [first, second], set.seedPolicy, seedBudget, expected - 1, (): undefined => undefined, columns,
        );
        assert.ok(!limited.success, `one fewer comparison than required for ${counts.join("/")}`);
        assert.match(limited.errors[0]!.reason, /aggregate descriptor pair budget exhausted/u);
        assert.equal(limited.errors[0]?.path, "$input.maximumComparisons");
        assert.deepEqual(limited.errors[0]?.value, { required: expected, limit: expected - 1 });
        assert.deepEqual(limited.value?.features, result.features);
        assert.deepEqual(limited.value?.pairs, []);
        assert.equal(limited.value?.descriptorComparisons, 0);
      }
    }
  });
});
