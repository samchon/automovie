import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { capturePlanRoundName } from "./capturePlanRoundName";

describe("capturePlanRoundName", (): void => {
  test("returns null for an absent key", (): void => {
    assert.equal(capturePlanRoundName("round", null), null);
  });

  test("admits one folder name of letters, digits, dots, underscores and hyphens", (): void => {
    assert.equal(capturePlanRoundName("round", "Fix-2.a_b"), "Fix-2.a_b");
  });

  test("refuses a leading mark, a separator or a blank", (): void => {
    for (const text of [".hidden", "-x", "a/b", "a b", ""])
      assert.throws(
        (): string | null => capturePlanRoundName("compare", text),
        {
          message: `Capture compare "${text}" is not a name of letters, digits, dots, underscores and hyphens`,
        },
      );
  });
});
