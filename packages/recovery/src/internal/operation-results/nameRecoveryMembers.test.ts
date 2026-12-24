import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nameRecoveryMembers } from "./nameRecoveryMembers";

describe("nameRecoveryMembers", (): void => {
  test("keeps the first owner of a name and gives the others a free one", (): void => {
    assert.deepEqual(nameRecoveryMembers(["left", "right"], "view"), ["left", "right"]);
    assert.deepEqual(nameRecoveryMembers(["left", "left", " "], "view"), ["left", "view-1", "view-2"]);
    // A given name is not taken away from its owner, also when that comes later.
    assert.deepEqual(
      nameRecoveryMembers(["", "view-0", "view-0"], "view"),
      ["view-0-2", "view-0", "view-2"],
    );
  });
});
