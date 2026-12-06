import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createInspectionMarkCoverageKey } from "./createInspectionMarkCoverageKey";

describe("createInspectionMarkCoverageKey", (): void => {
  test("keys a coverage row by its check and key", (): void => {
    assert.equal(createInspectionMarkCoverageKey({ check: "collision", key: "a|b" }), '["collision","a|b"]');
  });

  test("keeps rows apart whose joined text would coincide", (): void => {
    assert.notEqual(
      createInspectionMarkCoverageKey({ check: "a,b", key: "c" }),
      createInspectionMarkCoverageKey({ check: "a", key: "b,c" }),
    );
  });
});
