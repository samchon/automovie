import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IStepHistory } from "./IStepHistory";
import type { IStepStore } from "./IStepStore";
import { prepareStepStore } from "./prepareStepStore";

/** A cursor over x' = 3x + input(step), with its work counted. */
function counter(
  steps: number,
  history: IStepHistory,
  input: (step: number) => number = (step: number): number => step,
): { read: (step: number) => number; store: IStepStore; work: { advances: number; copies: number } } {
  const work: { advances: number; copies: number } = { advances: 0, copies: 0 };
  const held: { step: number; value: number } = { step: 0, value: 1 };
  const store: IStepStore = prepareStepStore<{ value: number }>("counter", steps, 8, history, {
    get step(): number {
      return held.step;
    },
    reset: (): void => {
      held.step = 0;
      held.value = 1;
    },
    save: (into: { value: number } | undefined): { value: number } => {
      ++work.copies;
      const state: { value: number } = into ?? { value: 0 };
      state.value = held.value;
      return state;
    },
    load: (state: { value: number }, step: number): void => {
      held.step = step;
      held.value = state.value;
    },
  });
  const advance = (to: number): void => {
    while (held.step < to) {
      const next: number = held.step + 1;
      // An input that throws leaves the cursor at no step.
      held.step = Infinity;
      held.value = (held.value * 3 + input(next)) % 1_000_003;
      held.step = next;
      ++work.advances;
    }
  };
  return {
    read: (step: number): number => {
      store.seek(step, advance);
      return held.value;
    },
    store,
    work,
  };
}

/** The recurrence evaluated from zero. */
function replayed(step: number, input: (step: number) => number = (at: number): number => at): number {
  let value: number = 1;
  for (let at: number = 1; at <= step; ++at) value = (value * 3 + input(at)) % 1_000_003;
  return value;
}

const N: number = 60;

describe("reads", () => {
  for (const stride of [1, 4, 7, N, N + 1]) {
    test(`forward reads advance each step once at stride ${stride}`, () => {
      const { read, work } = counter(N, { stride });
      for (let step: number = 0; step <= N; ++step) assert.equal(read(step), replayed(step));
      assert.equal(work.advances, N);
      // The last state is copied only if the cursor leaves it.
      assert.equal(work.copies, Math.floor((N - 1) / stride));
    });

    test(`reverse and shuffled reads replay less than one stride of ${stride}`, () => {
      const { read, work } = counter(N, { stride });
      read(N);
      for (let step: number = N; step >= 0; --step) {
        const before: number = work.advances;
        assert.equal(read(step), replayed(step));
        assert.ok(work.advances - before <= stride - 1);
      }
      for (let at: number = 0; at <= N; ++at) {
        const step: number = (at * 37) % (N + 1);
        const before: number = work.advances;
        assert.equal(read(step), replayed(step));
        assert.ok(work.advances - before <= stride - 1);
      }
    });
  }

  test("keeps nothing past the declared interval and still reads it", () => {
    const { read, work } = counter(N, { steps: 8, stride: 4 });
    assert.equal(read(N), replayed(N));
    assert.equal(work.copies, 2);
    assert.equal(read(20), replayed(20));
    assert.equal(work.advances, N + 12);
  });
});

describe("budget", () => {
  test("chooses the smallest stride that fits", () => {
    // Eight bytes a state: sixty fit 480 bytes, and six fit 48 bytes.
    assert.equal(counter(N, { bytes: 480 }).store.stride, 1);
    assert.equal(counter(N, { bytes: 479 }).store.stride, 2);
    assert.equal(counter(N, { bytes: 48 }).store.stride, 9);
    assert.equal(counter(N, { bytes: 0 }).store.stride, N + 1);
  });

  test("refuses a declared stride over the budget before any work", () => {
    assert.throws(() => counter(N, { stride: 6, bytes: 79 }), {
      name: "RangeError",
      message:
        "counter keeps 10 states of 8 bytes every 6 steps through step 60: 80 bytes exceed the 79-byte budget",
    });
    assert.equal(counter(N, { stride: 6, bytes: 80 }).store.stride, 6);
  });

  test("refuses a stride that is not a positive whole number", () => {
    for (const stride of [0, -1, 1.5])
      assert.throws(() => counter(N, { stride }), { name: "RangeError", message: new RegExp(`not ${stride}$`) });
  });
});

describe("invalidation", () => {
  test("serves no state at or after a changed input and keeps the earlier ones", () => {
    const changes: Map<number, number> = new Map();
    const input = (step: number): number => changes.get(step) ?? step;
    const { read, store, work } = counter(N, { stride: 4 }, input);
    read(N);
    changes.set(30, 5);
    store.invalidate(30);
    const before: number = work.advances;
    assert.equal(read(31), replayed(31, input));
    // Step 28 is the latest state before the change.
    assert.equal(work.advances - before, 3);
    assert.equal(read(N), replayed(N, input));
    assert.equal(read(29), replayed(29));
  });

  test("drops the state kept exactly at the changed step", () => {
    const changes: Map<number, number> = new Map();
    const input = (step: number): number => changes.get(step) ?? step;
    const { read, store } = counter(N, { stride: 4 }, input);
    read(N);
    changes.set(28, 5);
    store.invalidate(28);
    assert.equal(read(28), replayed(28, input));
  });

  test("leaves a cursor before the changed step where it is", () => {
    const { read, store, work } = counter(N, { stride: 4 });
    read(N);
    read(9);
    store.invalidate(10);
    const before: number = work.advances;
    read(9);
    assert.equal(work.advances, before);
  });

  test("restarts from zero when the whole interval changed", () => {
    const { read, store, work } = counter(N, { stride: 4 });
    read(N);
    store.invalidate(0);
    assert.equal(read(6), replayed(6));
    assert.equal(work.advances, N + 6);
  });
});

test("continues after a failed advance from the nearest kept state", () => {
  const broken: Set<number> = new Set([11]);
  const { read, work } = counter(N, { stride: 4 }, (step: number): number => {
    if (broken.has(step)) throw new Error("no input");
    return step;
  });
  assert.throws(() => read(20), { message: "no input" });
  broken.clear();
  const before: number = work.advances;
  assert.equal(read(9), replayed(9));
  assert.equal(work.advances - before, 1);
});
