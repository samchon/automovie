import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { captureFindingChangeOf } from "./captureFindingChangeOf";

describe("captureFindingChangeOf", (): void => {
  test("names the sign of a finding order", (): void => {
    assert.equal(captureFindingChangeOf(1), "worse");
    assert.equal(captureFindingChangeOf(0.5), "worse");
    assert.equal(captureFindingChangeOf(-1), "better");
    assert.equal(captureFindingChangeOf(0), "same");
  });
});
