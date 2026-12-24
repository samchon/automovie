import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

  test("starts the budget again at each report of the page, and stops listening at the end", async (): Promise<void> => {
    let listener: (() => void) | undefined;
    const progress = (heard: () => void): (() => void) => {
      listener = heard;
      return (): void => {
        listener = undefined;
      };
    };
    // Six reports, 20 ms apart, carry the task past its budget of 60 ms.
    const reported: Promise<string> = (async (): Promise<string> => {
      for (let i: number = 0; i < 6; ++i) {
        await new Promise<void>((resolve): void => {
          setTimeout(resolve, 20);
        });
        listener!();
      }
      return "prepared";
    })();
    assert.equal(await boundDrawTask(60, "Preparing", reported, progress), "prepared");
    assert.equal(listener, undefined);
    await assert.rejects(
      boundDrawTask(20, "Preparing", new Promise<never>((): void => {}), progress),
      { message: "Preparing did not finish, and the page reported nothing for 0.02 s" },
    );
    assert.equal(listener, undefined);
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
