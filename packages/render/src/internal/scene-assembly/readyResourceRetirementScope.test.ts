import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { createResourceRetirementScope } from "./createResourceRetirementScope";
import { readyResourceRetirementScope } from "./readyResourceRetirementScope";
import { trackScopedRetirement } from "./trackScopedRetirement";

describe("readyResourceRetirementScope", (): void => {
  test("admits allocation once every tracked retirement succeeded", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    let done: boolean = false;
    trackScopedRetirement(scope, async (): Promise<void> => {
      done = true;
    });
    await readyResourceRetirementScope(scope);
    assert.equal(done, true);
    assert.equal(scope.entries.size, 0);
  });

  test("refuses while a failed retirement stays retained", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    const cause: Error = new Error("held");
    trackScopedRetirement(scope, async (): Promise<void> => {
      throw cause;
    });
    await assert.rejects(readyResourceRetirementScope(scope), (error: unknown): boolean => error === cause);
  });

  test("rejects rather than throws for a closed scope", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    scope.closed = true;
    const pending: Promise<void> = readyResourceRetirementScope(scope);
    await assert.rejects(pending, /This resource owner has been closed\./);
  });
});
