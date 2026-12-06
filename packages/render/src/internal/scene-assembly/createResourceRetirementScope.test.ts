import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { createResourceRetirementScope } from "./createResourceRetirementScope";

describe("createResourceRetirementScope", (): void => {
  test("opens an empty scope that has not started closing", (): void => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    assert.equal(scope.closed, false);
    assert.equal(scope.closing, undefined);
    assert.equal(scope.owned.size, 0);
    assert.equal(scope.entries.size, 0);
  });

  test("gives each scope its own registries", (): void => {
    const first: IResourceRetirementScope = createResourceRetirementScope();
    const second: IResourceRetirementScope = createResourceRetirementScope();
    first.owned.set({}, async (): Promise<void> => {});
    assert.equal(second.owned.size, 0);
  });
});
