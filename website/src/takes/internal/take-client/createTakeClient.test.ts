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
import type { ITakeResult } from "../../structures/ITakeResult";
import type { ICostCache } from "../cost-cache/ICostCache";
import { createCostCache } from "../cost-cache/createCostCache";
import type { ITakeClient } from "./ITakeClient";
import { createTakeClient } from "./createTakeClient";

/** Record calls and supply a fresh packed take for each computation. */
function clientFor(
  bytes: number,
  recent: ICostCache<ITakeResult>,
): { client: ITakeClient; calls: ITakeRequest[] } {
  const calls: ITakeRequest[] = [];
  const client: ITakeClient = createTakeClient(
    async () => (request: ITakeRequest): ITakeResponse => {
      calls.push(request);
      return { kind: "take", take: made(bytes) };
    },
    recent,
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
  test("shares pending work by caller key and serves revisits from the cache", async () => {
    const recent: ICostCache<ITakeResult> = createCostCache(1024, 4);
    const { client, calls } = clientFor(64, recent);
    const [first, second, third] = await Promise.all([
      client.take("a", composition("a"), 24),
      client.take("a", composition("b"), 24),
      client.take("a", composition("a"), 24),
    ]);
    assert.equal(first, second);
    assert.equal(first, third);
    assert.equal(await client.take("a", composition("a"), 24), first);
    assert.equal(calls.length, 1);
    assert.equal(recent.cost, 64);
    assert.equal(recent.entries.size, 1);
    assert.notEqual(await client.take("another", composition("a"), 24), first);
    assert.equal(calls.length, 2);
  });

  test("bounds retained bytes and recomputes only evicted takes", async () => {
    const recent: ICostCache<ITakeResult> = createCostCache(1000, 8);
    const { client, calls } = clientFor(300, recent);
    for (let i: number = 0; i < 100; i++) {
      await client.take(`c${i}`, composition(`c${i}`), 24);
      assert.equal(recent.cost, Math.min(3, i + 1) * 300);
      assert.equal(recent.entries.size, Math.min(3, i + 1));
    }
    await client.take("c99", composition("c99"), 24);
    assert.equal(calls.length, 100, "a recent key is warm");
    await client.take("c0", composition("c0"), 24);
    assert.equal(calls.length, 101, "an evicted key is computed again");
  });

  test("returns a take larger than the whole budget without retaining it", async () => {
    const recent: ICostCache<ITakeResult> = createCostCache(100, 8);
    const { client } = clientFor(200, recent);
    assert.equal((await client.take("big", composition("big"), 24)).kind, "take");
    assert.equal(recent.entries.size, 0);
    assert.equal(recent.cost, 0);
  });

  test("counts sewn vertices even when there is no rigid track", async () => {
    const recent: ICostCache<ITakeResult> = createCostCache(256, 1);
    const take: ITake = made(0);
    take.track.orders = [];
    take.cloth = {
      subject: "cut", status: "solved",
      topology: {
        indices: [0, 1, 2], uvs: null,
        physicalVertices: {
          vertices: [0, 1, 2],
          sources: [0, 1, 2].map((id) => ({ id, domain: "cut" })),
        },
      },
      frames: [{
        domain: "cut", step: 0, bounds: null,
        mesh: { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null },
      }],
    };
    const client = createTakeClient(async () => () => ({ kind: "take", take }), recent);
    assert.equal((await client.take("sewn", composition("a"), 24)).kind, "take");
    assert.equal(recent.entries.size, 0, "the seam map puts the cut over budget");
    delete take.cloth.topology.physicalVertices;
    await client.take("plain", composition("b"), 24);
    assert.equal(recent.entries.size, 1, "the same unsewn triangle fits");
  });

  test("keeps a held take whole after the cache evicts it", async () => {
    const recent: ICostCache<ITakeResult> = createCostCache(1000, 1);
    const { client } = clientFor(8, recent);
    const held: ITakeResult = await client.take("held", composition("held"), 24);
    assert.ok(held.kind === "take");
    held.take.track.values.set([1, 2, 3, 4]);
    await client.take("other", composition("other"), 24);
    assert.equal(recent.entries.size, 1);
    assert.deepEqual([...held.take.track.values], [1, 2, 3, 4]);
    assert.equal(held.take.track.values.buffer.byteLength, 8);
  });

  test("drops abandoned requests during loading or in the queue, preserving the order of shared takes", async () => {
    const { client, calls } = clientFor(8, createCostCache(1024, 8));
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

  test("finishes a started take for reuse after its waiter aborts", async () => {
    const recent: ICostCache<ITakeResult> = createCostCache(1024, 8);
    const stop = new AbortController();
    let calls = 0;
    const client = createTakeClient(async () => (): ITakeResponse => {
      ++calls;
      stop.abort();
      return { kind: "take", take: made(16) };
    }, recent);
    const abandoned = client.take("run", composition("run"), 24, stop.signal);
    assert.equal((await rejection(abandoned)).name, "AbortError");
    const reused = await client.take("run", composition("run"), 24);
    assert.equal(reused.kind, "take");
    assert.equal(calls, 1);
    assert.equal(recent.cost, 16);
  });

  test("skips loading for a signal that has already aborted", async () => {
    let loads = 0;
    const client = createTakeClient(async () => {
      ++loads;
      throw new Error("unexpected load");
    }, createCostCache(1024, 8));
    const stop = new AbortController();
    stop.abort();
    assert.equal((await rejection(client.take("x", composition("x"), 24, stop.signal))).name, "AbortError");
    assert.equal(loads, 0);
  });

  test("retains strict refusals at no cost and charges only drawable previews", async () => {
    const recent: ICostCache<ITakeResult> = createCostCache(1024, 8);
    const value = made(96);
    let calls = 0;
    const client = createTakeClient(async () => (request): ITakeResponse => {
      ++calls;
      assert(request.kind === "take");
      return { kind: "refusal", refusal: REFUSAL, value: request.preview ? value : null };
    }, recent);
    const input = composition("blocked");
    const strict = await client.take("blocked", input, 24);
    assert.deepEqual(strict, { kind: "refusal", refusal: REFUSAL, value: null });
    assert.equal(recent.entries.size, 1);
    assert.equal(recent.cost, 0);
    const drawable = await client.take("blocked", input, 24, undefined, true);
    assert.deepEqual(drawable, { kind: "refusal", refusal: REFUSAL, value });
    assert.equal(recent.cost, 96);
    assert.equal(await client.take("blocked", input, 24, undefined, true), drawable);
    assert.equal(await client.take("blocked", input, 24), strict);
    assert.equal(calls, 2);
  });

  test("continues after load and computation errors and retries uncached failures", async () => {
    const recent: ICostCache<ITakeResult> = createCostCache(1024, 8);
    let loads = 0;
    const client = createTakeClient(async () => {
      if (++loads === 1) throw new Error("load failed");
      return (request): ITakeResponse => {
        if (loads === 2) throw new Error("calculation failed");
        if (request.kind === "verdicts") return { kind: "error", message: "no bounds" };
        return { kind: "take", take: made(8) };
      };
    }, recent);
    const errors = await Promise.all([
      rejection(client.take("a", composition("a"), 24)),
      rejection(client.take("b", composition("b"), 24)),
      rejection(client.verdicts(composition("b"))),
    ]);
    assert.deepEqual(errors.map((error) => error.message), ["load failed", "calculation failed", "no bounds"]);
    assert.equal(recent.entries.size, 0);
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
      }, createCostCache(1024, 8));
      assert.deepEqual(await client.verdicts(composition("a")), verdict);
    }
  });
});
