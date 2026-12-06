import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { worldRootObjectFields } from "./worldRootObjectFields";

describe("worldRootObjectFields", (): void => {
  test("returns a plain object itself", (): void => {
    const value: object = { a: 1 };
    assert.equal(worldRootObjectFields(value), value);
  });

  test("refuses arrays, null and primitives", (): void => {
    assert.equal(worldRootObjectFields([1]), undefined);
    assert.equal(worldRootObjectFields(null), undefined);
    assert.equal(worldRootObjectFields("a"), undefined);
    assert.equal(worldRootObjectFields(1), undefined);
    assert.equal(worldRootObjectFields(undefined), undefined);
  });
});
