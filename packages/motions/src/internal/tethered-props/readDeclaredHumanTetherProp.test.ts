import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readDeclaredHumanTetherProp } from "./readDeclaredHumanTetherProp";

describe("readDeclaredHumanTetherProp", () => {
  test("refuses an absent prop state on the tether axis", () => {
    const result: ReturnType<typeof readDeclaredHumanTetherProp> =
      readDeclaredHumanTetherProp(undefined, "ghost");
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]?.axis, "tether");
    assert.equal(result.errors[0]?.value, "ghost");
  });
});
