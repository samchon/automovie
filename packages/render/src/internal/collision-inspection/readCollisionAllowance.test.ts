import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICollectedCollisionParts } from "./ICollectedCollisionParts";
import { readCollisionAllowance } from "./readCollisionAllowance";

function collected(owners: Record<string, { body: string; give: number }>): ICollectedCollisionParts {
  return {
    parts: [],
    surfaces: new Map(),
    reasons: new Map(),
    boundsDeferred: false,
    truncated: false,
    exclusions: new Map(),
    owners: new Map(Object.entries(owners)),
    bodies: [],
  };
}

describe("readCollisionAllowance", (): void => {
  test("gives two parts of one jointed body that body's give", (): void => {
    const result: ICollectedCollisionParts = collected({
      thigh: { body: "hero", give: 0.004 },
      shin: { body: "hero", give: 0.004 },
    });
    assert.equal(readCollisionAllowance(result, "thigh", "shin"), 0.004);
    assert.equal(readCollisionAllowance(result, "shin", "thigh"), 0.004);
  });

  test("gives zero across bodies or when either part has no owner", (): void => {
    const result: ICollectedCollisionParts = collected({
      hero: { body: "hero", give: 0.004 },
      villain: { body: "villain", give: 0.004 },
    });
    assert.equal(readCollisionAllowance(result, "hero", "villain"), 0);
    assert.equal(readCollisionAllowance(result, "hero", "table"), 0);
    assert.equal(readCollisionAllowance(result, "table", "hero"), 0);
    assert.equal(readCollisionAllowance(result, "table", "chair"), 0);
  });
});
