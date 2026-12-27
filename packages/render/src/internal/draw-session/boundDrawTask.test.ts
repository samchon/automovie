import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test, vi } from "vitest";
import { boundDrawTask } from "./boundDrawTask";

describe("boundDrawTask", (): void => {
  beforeEach((): void => void vi.useFakeTimers());
  afterEach((): void => void vi.useRealTimers());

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
    const refused: Promise<void> = assert.rejects(
      boundDrawTask(20, "Placing 2 s", new Promise<never>((): void => {})),
      {
        message:
          "Placing 2 s did not finish within 0.02 s; the browser did not acknowledge completion",
      },
    );
    await vi.advanceTimersByTimeAsync(20);
    await refused;
  });

  test("starts the budget again at each report of the page, and stops listening at the end", async (): Promise<void> => {
    let listener: (() => void) | undefined;
    const progress = (heard: () => void): (() => void) => {
      listener = heard;
      return (): void => {
        listener = undefined;
      };
    };
    // Six reports, 40 ms apart, carry the task past its budget of 60 ms.
    let finish!: (value: string) => void;
    const reported: Promise<string> = new Promise<string>((resolve): void => {
      finish = resolve;
    });
    const prepared: Promise<string> = boundDrawTask(60, "Preparing", reported, progress);
    for (let i: number = 0; i < 6; ++i) {
      await vi.advanceTimersByTimeAsync(40);
      listener!();
    }
    finish("prepared");
    assert.equal(await prepared, "prepared");
    assert.equal(listener, undefined);
    const refused: Promise<void> = assert.rejects(
      boundDrawTask(20, "Preparing", new Promise<never>((): void => {}), progress),
      { message: "Preparing did not finish, and the page reported nothing for 0.02 s" },
    );
    await vi.advanceTimersByTimeAsync(20);
    await refused;
    assert.equal(listener, undefined);
  });

  test("leaves no timer behind once the task settles", async (): Promise<void> => {
    let finish!: (value: string) => void;
    const drawn: Promise<string> = boundDrawTask(
      200,
      "Drawing",
      new Promise<string>((resolve): void => {
        finish = resolve;
      }),
    );
    await vi.advanceTimersByTimeAsync(199);
    assert.equal(vi.getTimerCount(), 1);
    finish("held");
    assert.equal(await drawn, "held");
    assert.equal(vi.getTimerCount(), 0);
  });
});
