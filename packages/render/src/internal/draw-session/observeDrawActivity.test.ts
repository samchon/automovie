import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import type { IAutoMovieRenderDrawActivity } from "../../draw/IAutoMovieRenderDrawActivity";
import { observeDrawActivity } from "./observeDrawActivity";

describe("observeDrawActivity", (): void => {
  const operation: IAutoMovieRenderDrawActivity.IOperation = {
    stage: "navigate",
    budgetMilliseconds: 600_000,
  };

  test("reports the request before the operation and its completion after it settles", async (): Promise<void> => {
    const activity: IAutoMovieRenderDrawActivity[] = [];
    const result: string = await observeDrawActivity(
      (event: IAutoMovieRenderDrawActivity): void => {
        activity.push(event);
      },
      operation,
      async (): Promise<string> => {
        assert.deepEqual(activity, [{ ...operation, type: "requested" }]);
        return "loaded";
      },
    );
    assert.equal(result, "loaded");
    assert.equal(activity.length, 2);
    const [, completion] = activity;
    assert.ok(completion?.type === "acknowledged");
    assert.equal(completion.stage, "navigate");
    assert.equal(completion.budgetMilliseconds, 600_000);
    assert.ok(Number.isFinite(completion.elapsedMilliseconds));
    assert.ok(completion.elapsedMilliseconds >= 0);
  });

  test("propagates a failed completion clock without announcing a false acknowledgement", async (): Promise<void> => {
    const fault = new Error("clock unavailable");
    const seen: string[] = [];
    const clock = vi.spyOn(performance, "now").mockReturnValueOnce(4)
      .mockImplementationOnce((): never => { throw fault; });
    try {
      await assert.rejects(observeDrawActivity(
        (event) => { seen.push(event.type); },
        operation,
        async () => { seen.push("run"); },
      ), (error: unknown): boolean => error === fault);
    } finally {
      clock.mockRestore();
    }
    assert.deepEqual(seen, ["requested", "run"]);
  });

  test("leaves a rejected operation at its request and rethrows its error", async (): Promise<void> => {
    const activity: IAutoMovieRenderDrawActivity[] = [];
    const failure: Error = new Error("navigation reached its deadline");
    await assert.rejects(
      observeDrawActivity(
        (event: IAutoMovieRenderDrawActivity): void => {
          activity.push(event);
        },
        operation,
        (): Promise<never> => Promise.reject(failure),
      ),
      (error: unknown): boolean => error === failure,
    );
    assert.deepEqual(activity, [{ ...operation, type: "requested" }]);
  });

  test("runs the operation alone without an observer", async (): Promise<void> => {
    assert.equal(
      await observeDrawActivity(undefined, operation, async () => 7),
      7,
    );
  });
});
