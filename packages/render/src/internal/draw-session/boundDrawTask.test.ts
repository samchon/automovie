import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundDrawTask } from "./boundDrawTask";

describe("boundDrawTask", (): void => {
  test("settles with the task's value when it finishes inside the budget", async (): Promise<void> => {
    assert.equal(
      await boundDrawTask(1_000, "Drawing", Promise.resolve("picture")),
      "picture",
    );
  });

  test("rejects with the task's own error when it fails inside the budget", async (): Promise<void> => {
    const failure: Error = new Error("the page crashed");
    await assert.rejects(
      boundDrawTask(1_000, "Drawing", Promise.reject(failure)),
      (error: unknown): boolean => error === failure,
    );
  });

  test("names the task and its budget in seconds once the budget passes first", async (): Promise<void> => {
    await assert.rejects(
      boundDrawTask(20, "Placing 2 s", new Promise<never>((): void => {})),
      {
        message:
          "Placing 2 s did not finish within 0.02 s; the browser did not acknowledge completion",
      },
    );
  });

  test("keeps the task's value when the task settles before a later timer would", async (): Promise<void> => {
    const late: Promise<string> = new Promise<string>(
      (resolve: (value: string) => void): void => {
        setTimeout((): void => resolve("held"), 5);
      },
    );
    assert.equal(await boundDrawTask(200, "Drawing", late), "held");
  });
});
