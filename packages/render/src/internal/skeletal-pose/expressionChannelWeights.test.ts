import type { IAutoMovieExpression } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { expressionChannelWeights } from "./expressionChannelWeights";

describe("expressionChannelWeights", (): void => {
  test("reads no channel without an expression or for the neutral preset", (): void => {
    assert.equal(expressionChannelWeights(null).size, 0);
    assert.equal(expressionChannelWeights({ preset: "neutral", intensity: 1, blendshapes: null }).size, 0);
  });

  test("raises the preset's own channel to the clamped intensity", (): void => {
    assert.equal(expressionChannelWeights({ preset: "happy", intensity: 0.4, blendshapes: null }).get("happy"), 0.4);
    assert.equal(expressionChannelWeights({ preset: "happy", intensity: 3, blendshapes: null }).get("happy"), 1);
  });

  test("lets an authored blendshape replace a preset channel with its clamped weight", (): void => {
    const expression = {
      preset: "happy",
      intensity: 1,
      blendshapes: [{ channel: "happy", weight: 0.25 }, { channel: "custom", weight: -1 }],
    } as unknown as IAutoMovieExpression;
    const weights = expressionChannelWeights(expression);
    assert.equal(weights.get("happy"), 0.25);
    assert.equal(weights.get("custom"), 0);
  });
});
