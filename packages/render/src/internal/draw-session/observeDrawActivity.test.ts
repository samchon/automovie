import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
    assert.ok(completion.elapsedMilliseconds >= 0);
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
