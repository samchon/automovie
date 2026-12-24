import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryImageFeatureExtractor,
  IAutoMovieRecoveryImageFeaturesExtraction,
} from "@automovie/interface";

import { createRecoveryMapNumericalFixture } from "../test/recovery/createRecoveryMapNumericalFixture";
import { observeRecoveryImageFeatures } from "./observeRecoveryImageFeatures";

describe("observeRecoveryImageFeatures", (): void => {
  const fixture: ReturnType<typeof createRecoveryMapNumericalFixture> = createRecoveryMapNumericalFixture();
  const input: IAutoMovieRecoveryCameraMapInput = fixture.input;
  const population: IAutoMovieRecoveryImageFeaturesExtraction.IResult = fixture.features[0]!;
  const extractor: IAutoMovieRecoveryImageFeatureExtractor = {
    id: "analytic-identities",
    length: 128,
    extract: () => ({ success: true, value: population }),
  };
  function observe(other: IAutoMovieRecoveryImageFeatureExtractor): ReturnType<typeof observeRecoveryImageFeatures> {
    return observeRecoveryImageFeatures(input.views[0]!, input.seedPolicy, input.seedBudget, other, "$input.seedBudget");
  }

  test("passes a supplied extractor's population on", (): void => {
    const result: ReturnType<typeof observe> = observe(extractor);
    assert.ok(result.success);
    assert.equal(result.value, population);
  });

  test("refuses a population with another name or length than its extractor states", (): void => {
    const named: ReturnType<typeof observe> = observe({ ...extractor, id: "learned-v2" });
    assert.ok(!named.success);
    assert.equal(named.errors[0]?.path, "$options.extractor.id");
    const short: ReturnType<typeof observe> = observe({ ...extractor, length: 64 });
    assert.ok(!short.success);
    assert.equal(short.errors[0]?.path, "$options.extractor.length");
    assert.equal(short.errors[0]?.value, 128);
  });

  test("names the budget by its address in the caller's input", (): void => {
    const result: ReturnType<typeof observe> = observe({
      ...extractor,
      extract: (_view, _policy, _budget, budgetPath) => ({
        success: false,
        value: null,
        errors: [{
          domain: "recovery", kind: "camera-budget", severity: "error", path: `${budgetPath}.maxCandidates`,
          value: { required: 2, limit: 1 }, expected: "less", reason: "too many", fix: "raise it",
        }],
      }),
    });
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.path, "$input.seedBudget.maxCandidates");
  });
});
