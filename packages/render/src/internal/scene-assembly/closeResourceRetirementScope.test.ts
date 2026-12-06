import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { closeResourceRetirementScope } from "./closeResourceRetirementScope";
import { createResourceRetirementScope } from "./createResourceRetirementScope";
import { ownScopedResource } from "./ownScopedResource";

describe("closeResourceRetirementScope", (): void => {
  test("closes, retires every owned resource once and shares one completion", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    const retired: string[] = [];
    ownScopedResource(scope, { id: 1 }, async (): Promise<void> => {
      retired.push("a");
    });
    ownScopedResource(scope, { id: 2 }, async (): Promise<void> => {
      retired.push("b");
    });
    const first: Promise<void> = closeResourceRetirementScope(scope);
    const second: Promise<void> = closeResourceRetirementScope(scope);
    assert.equal(first, second);
    assert.equal(scope.closed, true);
    assert.equal(scope.owned.size, 0);
    await first;
    assert.deepEqual(retired, ["a", "b"]);
  });

  test("keeps a failed retirement's cause for every later close caller", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    const cause: Error = new Error("buffer");
    ownScopedResource(scope, {}, async (): Promise<void> => {
      throw cause;
    });
    await assert.rejects(closeResourceRetirementScope(scope), (error: unknown): boolean => error === cause);
    await assert.rejects(closeResourceRetirementScope(scope), (error: unknown): boolean => error === cause);
  });
});
