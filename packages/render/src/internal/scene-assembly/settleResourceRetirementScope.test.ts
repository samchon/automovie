import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { createResourceRetirementScope } from "./createResourceRetirementScope";
import { settleResourceRetirementScope } from "./settleResourceRetirementScope";
import { trackScopedRetirement } from "./trackScopedRetirement";

describe("settleResourceRetirementScope", (): void => {
  test("resolves an empty scope", async (): Promise<void> => {
    await settleResourceRetirementScope(createResourceRetirementScope());
  });

  test("removes successful attempts and keeps a failed one with its identity", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    const cause: Error = new Error("texture stuck");
    const ok = async (): Promise<void> => {};
    const bad = async (): Promise<void> => {
      throw cause;
    };
    trackScopedRetirement(scope, ok);
    trackScopedRetirement(scope, bad);
    await assert.rejects(settleResourceRetirementScope(scope), (error: unknown): boolean => error === cause);
    assert.deepEqual([...scope.entries.keys()], [bad]);
    await assert.rejects(settleResourceRetirementScope(scope), (error: unknown): boolean => error === cause);
  });

  test("includes an attempt tracked while settlement waits", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    const order: string[] = [];
    const late = async (): Promise<void> => {
      order.push("late");
    };
    const first = async (): Promise<void> => {
      order.push("first");
      trackScopedRetirement(scope, late);
    };
    trackScopedRetirement(scope, first);
    await settleResourceRetirementScope(scope);
    assert.deepEqual(order, ["first", "late"]);
    assert.equal(scope.entries.size, 0);
  });

  test("aggregates several failures in attempt order without retrying them", async (): Promise<void> => {
    const scope: IResourceRetirementScope = createResourceRetirementScope();
    const a: Error = new Error("a");
    const b: Error = new Error("b");
    let calls: number = 0;
    trackScopedRetirement(scope, async (): Promise<void> => {
      ++calls;
      throw a;
    });
    trackScopedRetirement(scope, async (): Promise<void> => {
      ++calls;
      throw b;
    });
    await assert.rejects(
      settleResourceRetirementScope(scope),
      (error: unknown): boolean =>
        error instanceof AggregateError && error.errors[0] === a && error.errors[1] === b,
    );
    await assert.rejects(settleResourceRetirementScope(scope));
    assert.equal(calls, 2);
  });
});
