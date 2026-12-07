import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { isReversedRecoveryWord } from "./isReversedRecoveryWord";

describe("isReversedRecoveryWord", (): void => {
  test("compares a word against its reverse in code-unit order", (): void => {
    assert.equal(isReversedRecoveryWord(["a", "b", "c"]), false);
    assert.equal(isReversedRecoveryWord(["c", "b", "a"]), true);
    assert.equal(isReversedRecoveryWord(["a", "b", "a"]), false);
    assert.equal(isReversedRecoveryWord(["v", "z", "a", "v"]), true);
    assert.equal(isReversedRecoveryWord(["v", "a", "z", "v"]), false);
  });
});
