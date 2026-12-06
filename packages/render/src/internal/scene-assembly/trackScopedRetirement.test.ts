import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IResourceRetirementOutcome } from "./IResourceRetirementOutcome";
import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { createResourceRetirementScope } from "./createResourceRetirementScope";
import { trackScopedRetirement } from "./trackScopedRetirement";

describe("trackScopedRetirement", (): void => {
  test("starts the attempt on a later microtask and records success", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    let calls: number = 0;
    const retire = async (): Promise<void> => {
      ++calls;
    };
    trackScopedRetirement(scope, retire);
    assert.equal(calls, 0);
    const outcome: IResourceRetirementOutcome = await scope.entries.get(retire)!;
    assert.deepEqual(outcome, { success: true });
    assert.equal(calls, 1);
  });

  test("records a rejection with its original cause instead of rejecting", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    const cause: Error = new Error("lost context");
    const retire = async (): Promise<void> => {
      throw cause;
    };
    trackScopedRetirement(scope, retire);
    const outcome: IResourceRetirementOutcome = await scope.entries.get(retire)!;
    assert.equal(outcome.success, false);
    assert.equal(outcome.success === false ? outcome.error : undefined, cause);
  });

  test("observes one operation once while it stays tracked", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    let calls: number = 0;
    const retire = async (): Promise<void> => {
      ++calls;
    };
    trackScopedRetirement(scope, retire);
    const first: Promise<IResourceRetirementOutcome> | undefined = scope.entries.get(retire);
    trackScopedRetirement(scope, retire);
    assert.equal(scope.entries.get(retire), first);
    await first;
    assert.equal(calls, 1);
  });
});
