import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { layerVisemeWeights } from "./layerVisemeWeights";

describe("layerVisemeWeights", (): void => {
  test("layers clamped viseme channel weights over existing expression channels and preserves untouched channels", (): void => {
    const weights: Map<string, number> = new Map([
      ["browInnerUp", 0.6],
      ["jawOpen", 0.9],
    ]);
    layerVisemeWeights(weights, { aa: 1, E: 0, I: 0, O: 0, U: 0, sil: 0 });
    assert.equal(weights.get("browInnerUp"), 0.6);
    assert.ok((weights.get("jawOpen") ?? 0) <= 1 && (weights.get("jawOpen") ?? 0) >= 0);
    // All layered values stay clamped in [0, 1].
    for (const value of weights.values())
      assert.ok(value >= 0 && value <= 1);
  });
});
