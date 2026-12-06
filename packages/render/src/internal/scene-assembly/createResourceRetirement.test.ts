import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createResourceRetirement } from "./createResourceRetirement";

/** The reason a promise rejects, or a marker when it fulfils. */
async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error: unknown) {
    return error;
  }
  return FULFILLED;
}

const FULFILLED: { readonly fulfilled: true } = { fulfilled: true };

describe("createResourceRetirement", (): void => {
  test("fulfils after every operation ran once, however often it is requested", async (): Promise<void> => {
    const runs: number[] = [0, 0];
    const retire: () => Promise<void> = createResourceRetirement([
      (): void => {
        ++runs[0]!;
      },
      async (): Promise<void> => {
        ++runs[1]!;
      },
    ]);
    const first: Promise<void> = retire();
    assert.equal(retire(), first);
    await first;
    await retire();
    assert.deepEqual(runs, [1, 1]);
  });

  test("starts every operation even when an earlier one fails, then rejects with its cause by identity", async (): Promise<void> => {
    const cause: Error = new Error("sync failure");
    let later: number = 0;
    const retire: () => Promise<void> = createResourceRetirement([
      (): void => {
        throw cause;
      },
      (): void => {
        ++later;
      },
    ]);
    assert.equal(await rejection(retire()), cause);
    assert.equal(later, 1);
    assert.equal(await rejection(retire()), cause);
    assert.equal(later, 1);
  });

  test("reports every failed operation, synchronous or asynchronous, in operation order", async (): Promise<void> => {
    const sync: Error = new Error("sync");
    const asynchronous: Error = new Error("async");
    const retire: () => Promise<void> = createResourceRetirement([
      (): void => {
        throw sync;
      },
      (): void => {},
      async (): Promise<void> => {
        throw asynchronous;
      },
    ]);
    const error: unknown = await rejection(retire());
    assert.ok(error instanceof AggregateError);
    assert.equal(error.message, "Resource retirement failed: sync; async");
    assert.deepEqual(error.errors, [sync, asynchronous]);
  });

  test("waits for a pending operation before it completes", async (): Promise<void> => {
    let release: () => void = (): void => {};
    const pending: Promise<void> = new Promise<void>((resolve: () => void): void => {
      release = resolve;
    });
    const retire: () => Promise<void> = createResourceRetirement([(): Promise<void> => pending]);
    let settled: boolean = false;
    const completion: Promise<void> = retire().then((): void => {
      settled = true;
    });
    for (let turn: number = 0; turn < 10; ++turn) await Promise.resolve();
    assert.equal(settled, false);
    release();
    await completion;
    assert.equal(settled, true);
  });

  test("puts the primary failure first and always rejects with it", async (): Promise<void> => {
    const primary: Error = new Error("construction failed");
    const alone: () => Promise<never> = createResourceRetirement([(): void => {}], { error: primary });
    assert.equal(await rejection(alone()), primary);

    const late: Error = new Error("disposal failed");
    const both: () => Promise<never> = createResourceRetirement(
      [
        (): void => {
          throw late;
        },
      ],
      { error: primary },
    );
    const error: unknown = await rejection(both());
    assert.ok(error instanceof AggregateError);
    assert.equal(error.message, "Resource retirement failed: construction failed; disposal failed");
    assert.deepEqual(error.errors, [primary, late]);
  });
});
