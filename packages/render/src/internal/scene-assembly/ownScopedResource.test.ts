import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { createResourceRetirementScope } from "./createResourceRetirementScope";
import { ownScopedResource } from "./ownScopedResource";

describe("ownScopedResource", (): void => {
  test("registers the resource with its retirement and starts nothing", (): void => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    const resource: object = {};
    let calls: number = 0;
    const retire = async (): Promise<void> => {
      ++calls;
    };
    ownScopedResource(scope, resource, retire);
    assert.equal(scope.owned.get(resource), retire);
    assert.equal(scope.entries.size, 0);
    assert.equal(calls, 0);
  });

  test("refuses a second owner for the same resource and keeps the first", (): void => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    const resource: object = {};
    const first = async (): Promise<void> => {};
    ownScopedResource(scope, resource, first);
    assert.throws(
      (): void => ownScopedResource(scope, resource, async (): Promise<void> => {}),
      /This resource already has a retirement owner\./,
    );
    assert.equal(scope.owned.get(resource), first);
  });

  test("refuses registration after the scope closed", (): void => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    scope.closed = true;
    assert.throws(
      (): void => ownScopedResource(scope, {}, async (): Promise<void> => {}),
      /This resource owner has been closed\./,
    );
    assert.equal(scope.owned.size, 0);
  });
});
