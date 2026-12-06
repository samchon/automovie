import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { raiseExpressionWeight } from "./raiseExpressionWeight";

describe("raiseExpressionWeight", (): void => {
  test("sets an absent channel to the clamped weight", (): void => {
    const weights: Map<string, number> = new Map();
    raiseExpressionWeight(weights, "smile", 0.4);
    raiseExpressionWeight(weights, "blink", 2);
    assert.deepEqual([...weights], [["smile", 0.4], ["blink", 1]]);
  });

  test("never lowers a channel already set higher", (): void => {
    const weights: Map<string, number> = new Map([["smile", 0.8]]);
    raiseExpressionWeight(weights, "smile", 0.3);
    assert.equal(weights.get("smile"), 0.8);
    raiseExpressionWeight(weights, "smile", 0.9);
    assert.equal(weights.get("smile"), 0.9);
  });
});
