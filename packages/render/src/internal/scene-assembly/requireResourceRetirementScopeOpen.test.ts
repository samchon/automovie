import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { createResourceRetirementScope } from "./createResourceRetirementScope";
import { requireResourceRetirementScopeOpen } from "./requireResourceRetirementScopeOpen";

describe("requireResourceRetirementScopeOpen", (): void => {
  test("admits an open scope", (): void => {
    assert.doesNotThrow((): void =>
      requireResourceRetirementScopeOpen(createResourceRetirementScope()),
    );
  });

  test("refuses a closed scope", (): void => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    scope.closed = true;
    assert.throws(
      (): void => requireResourceRetirementScopeOpen(scope),
      /This resource owner has been closed\./,
    );
  });
});
