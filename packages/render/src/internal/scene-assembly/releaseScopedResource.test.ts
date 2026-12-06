import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { createResourceRetirementScope } from "./createResourceRetirementScope";
import { ownScopedResource } from "./ownScopedResource";
import { releaseScopedResource } from "./releaseScopedResource";

describe("releaseScopedResource", (): void => {
  test("moves a registered resource's retirement into tracking once", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    const resource: object = {};
    let calls: number = 0;
    const retire = async (): Promise<void> => {
      ++calls;
    };
    ownScopedResource(scope, resource, retire);
    releaseScopedResource(scope, resource);
    releaseScopedResource(scope, resource);
    assert.equal(scope.owned.has(resource), false);
    assert.equal(scope.entries.size, 1);
    await scope.entries.get(retire);
    assert.equal(calls, 1);
  });

  test("ignores a resource it does not own", (): void => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    releaseScopedResource(scope, {});
    assert.equal(scope.entries.size, 0);
  });
});
