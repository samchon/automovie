import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  IPlaygroundComposition,
  IPlaygroundRefusal,
  ITake,
  ITakeRequest,
  ITakeResponse,
  IVerdictsReady,
} from "@automovie/gallery";
import type { IAutoMovieConstraintError } from "@automovie/interface";
import type { ITakeClient } from "./ITakeClient";
import { createTakeClient } from "./createTakeClient";

/** Record calls and supply a fresh packed take for each computation. */
function clientFor(
  bytes: number,
): { client: ITakeClient; calls: ITakeRequest[] } {
  const calls: ITakeRequest[] = [];
  const client: ITakeClient = createTakeClient(
    async () => (request: ITakeRequest): ITakeResponse => {
      calls.push(request);
      return { kind: "take", take: made(bytes) };
    },
  );
  return { client, calls };
}

function composition(seed: string): IPlaygroundComposition {
  return { version: 3, seed, performers: [], mutuals: [] };
}

/** A take whose packed track owns a buffer of `bytes` bytes. */
function made(bytes: number): ITake {
  return {
    duration: 0,
    track: {
      fps: 24,
      frames: 1,
      orders: [["frame"]],
      values: new Int16Array(bytes / 2),
    },
    reflection: [],
    figures: [],
    props: [],
    timeline: { duration: 0, tracks: [] },
  };
}

const REFUSAL: IPlaygroundRefusal = {
  kind: "range",
  message: "out of reach",
  performer: "a",
  act: "reach",
  instance: 0,
  axis: "x",
  value: 2,
  feasible: null,
  alternatives: [],
  fix: "move closer",
};

/** The error a promise rejects with; it must reject. */
async function rejection(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise;
  } catch (error: unknown) {
    assert.ok(error instanceof Error, "rejects with an Error");
    return error;
  }
  assert.fail("the promise resolved");
}

describe("createTakeClient", () => {
  test("shares in-flight work by caller key without memoizing settled results", async () => {
    const { client, calls } = clientFor(64);
    const [first, second, third] = await Promise.all([
      client.take("a", composition("a"), 24),
      client.take("a", composition("b"), 24),
      client.take("a", composition("a"), 24),
    ]);
    assert.equal(first, second);
    assert.equal(first, third);
    assert.equal(calls.length, 1);
    const revisited = await client.take("a", composition("a"), 24);
    assert.notEqual(revisited, first);
    assert.equal(calls.length, 2);
    assert.notEqual(await client.take("another", composition("a"), 24), revisited);
    assert.equal(calls.length, 3);
  });

  test("drops abandoned requests during loading or in the queue, preserving the order of shared takes", async () => {
    const { client, calls } = clientFor(8);
    const abort = new AbortController();
    const abandoned = ["loading", "shared", "queued"].map((name) =>
      rejection(client.take(name, composition(name), 24, abort.signal)),
    );
    const shared = client.take("shared", composition("shared"), 24);
    abort.abort();
    const retry = client.take("queued", composition("retry"), 24);
    for (const error of await Promise.all(abandoned)) assert.equal(error.name, "AbortError");
    assert.equal((await shared).kind, "take");
    assert.equal((await retry).kind, "take");
    assert.deepEqual(calls.map(({ composition }) => composition.seed), ["shared", "retry"]);
  });

  test("skips loading for a signal that has already aborted", async () => {
    let loads = 0;
    const client = createTakeClient(async () => {
      ++loads;
      throw new Error("unexpected load");
    });
    const stop = new AbortController();
    stop.abort();
    assert.equal((await rejection(client.take("x", composition("x"), 24, stop.signal))).name, "AbortError");
    assert.equal(loads, 0);
  });

  test("hands every caller what is drawn of a flawed take with what is wrong with it", async () => {
    const value = made(96);
    let calls = 0;
    const client = createTakeClient(async () => (request): ITakeResponse => {
      ++calls;
      assert(request.kind === "take");
      return { kind: "refusal", refusal: REFUSAL, value: request.composition.seed === "blocked" ? value : null };
    });
    const input = composition("blocked");
    const [first, second, empty] = await Promise.all([
      client.take("blocked", input, 24),
      client.take("blocked", input, 24),
      client.take("empty", composition("empty"), 24),
    ]);
    assert.deepEqual(first, { kind: "refusal", refusal: REFUSAL, value });
    assert.equal(second, first);
    assert.deepEqual(empty, { kind: "refusal", refusal: REFUSAL, value: null });
    assert.equal(calls, 2);
  });

  test("continues after load and computation errors and retries subsequent calls", async () => {
    let loads = 0;
    const client = createTakeClient(async () => {
      if (++loads === 1) throw new Error("load failed");
      return (request): ITakeResponse => {
        if (loads === 2) throw new Error("calculation failed");
        if (request.kind === "verdicts") return { kind: "error", message: "no bounds" };
        return { kind: "take", take: made(8) };
      };
    });
    const errors = await Promise.all([
      rejection(client.take("a", composition("a"), 24)),
      rejection(client.take("b", composition("b"), 24)),
      rejection(client.verdicts(composition("b"))),
    ]);
    assert.deepEqual(errors.map((error) => error.message), ["load failed", "calculation failed", "no bounds"]);
    assert.equal((await client.take("a", composition("a"), 24)).kind, "take");
    assert.equal((await client.take("b", composition("b"), 24)).kind, "take");
    assert.equal(loads, 5);
  });

  test("returns original verdict findings with or without a partial report", async (): Promise<void> => {
    const error: IAutoMovieConstraintError = {
      domain: "constraint", kind: "coverage", severity: "error", path: "performers.body",
      value: "absent", expected: "An installed body.", reason: "The named body is absent.",
      fix: "Select an installed body.", location: { subject: "reader", filmTime: 0 },
    };
    const warning: IAutoMovieConstraintError = {
      ...error, severity: "warning", path: "sway", location: { subject: "actor", filmTime: 1 },
    };
    for (const value of [null, { clean: false, text: "Bounds for the admitted actor", findings: [] }]) {
      const verdict: IVerdictsReady["verdicts"] = { success: false, value, errors: [error], warnings: [warning] };
      const client = createTakeClient(async () => (request): ITakeResponse => {
        assert.equal(request.kind, "verdicts");
        return { kind: "verdicts", verdicts: verdict };
      });
      assert.deepEqual(await client.verdicts(composition("a")), verdict);
    }
  });
});
