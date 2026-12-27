import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { afterEach, beforeEach, describe, test, vi } from "vitest";

import { downloadPhotoModel } from "./downloadPhotoModel";

const URL_OF_MODEL: string = "https://example.org/model";

/** A whole second, since the date of a header tells no smaller part. */
const BEGIN: number = Date.UTC(2026, 0, 1);

/** One answer of the host, which ends as soon as the request is given up. */
type Answer = (signal: AbortSignal) => Promise<Response> | Response;

/** What became of a download, and at which milliseconds after its begin. */
interface IOutcome {
  readonly bytes: readonly number[] | null;
  readonly error: unknown;
  readonly at: number;
  readonly asked: readonly number[];
}

function refuse(status: number, headers: Record<string, string> = {}): Answer {
  return () => new Response("busy", { status, headers });
}

function give(...bytes: readonly number[]): Answer {
  return () => new Response(Uint8Array.from(bytes));
}

/** A body whose bytes come at these milliseconds, and which ends with the last one or never does. */
function trickle(times: readonly number[], ends: boolean): Answer {
  return (signal) => new Response(new ReadableStream<Uint8Array>({
    start(controller): void {
      signal.addEventListener("abort", () => controller.error(signal.reason));
      for (const [i, time] of times.entries())
        setTimeout(() => {
          if (signal.aborted) return;
          controller.enqueue(Uint8Array.of(i));
          if (ends && i + 1 === times.length) controller.close();
        }, time);
    },
  }));
}

describe("downloadPhotoModel on a clock and a host of the test", (): void => {
  beforeEach((): void => {
    vi.useFakeTimers({ now: BEGIN, toFake: ["setTimeout", "clearTimeout", "Date"] });
  });
  afterEach((): void => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** Download from a host that gives these answers in turn, and the last one from there on. */
  async function download(
    answers: readonly Answer[],
    [idle, retries, backoff]: readonly (number | undefined)[] = [],
    init: RequestInit = {},
  ): Promise<IOutcome> {
    const asked: number[] = [];
    vi.stubGlobal("fetch", async (url: string, { signal }: { signal: AbortSignal }): Promise<Response> => {
      assert.equal(url, URL_OF_MODEL);
      signal.throwIfAborted();
      asked.push(Date.now() - BEGIN);
      return answers[Math.min(asked.length, answers.length) - 1]!(signal);
    });
    const outcome: Promise<IOutcome> = downloadPhotoModel(URL_OF_MODEL, init, idle, retries, backoff).then(
      (bytes) => ({ bytes: [...new Uint8Array(bytes)], error: null, at: Date.now() - BEGIN, asked }),
      (error: unknown) => ({ bytes: null, error, at: Date.now() - BEGIN, asked }),
    );
    await vi.advanceTimersByTimeAsync(120_000);
    const told: IOutcome = await outcome;
    assert.equal(vi.getTimerCount(), 0, "nothing goes on waiting");
    return told;
  }

  test("reads a slow file to its end although it takes longer than the idle limit", async (): Promise<void> => {
    const { bytes, at } = await download([trickle([400, 800, 1200, 1600], true)], [500]);
    assert.deepEqual([bytes, at], [[0, 1, 2, 3], 1600]);
  });

  test("leaves a host that says nothing for the idle limit, before its answer or behind a byte", async (): Promise<void> => {
    const mute: Answer = (signal) => new Promise((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason));
    });
    for (const [answer, end] of [[mute, 500], [trickle([], false), 500], [trickle([300, 700], false), 1200]] as const) {
      const { error, at, asked } = await download([answer], [500]);
      assert.match(String(error), /sent nothing for 500 milliseconds/u);
      assert.deepEqual([at, asked], [end, [0]]);
      vi.setSystemTime(BEGIN);
    }
  });

  test.each([400, 401, 403, 404, 410, 501])("reports the refusal %i at once", async (status): Promise<void> => {
    const { error, at, asked } = await download([refuse(status)]);
    assert.match(String(error), new RegExp(`request failed \\(${status}\\)`, "u"));
    assert.deepEqual([at, asked], [0, [0]]);
  });

  test.each([429, 500, 502, 503, 504])("asks again behind the passing refusal %i", async (status): Promise<void> => {
    const { bytes, asked } = await download([refuse(status), refuse(status), give(9, 8, 7)], [500, 4, 10]);
    // 10 ms and then twice as long.
    assert.deepEqual([bytes, asked], [[9, 8, 7], [0, 10, 30]]);
  });

  test("waits twice as long each time, no longer than the idle limit, and then reports the last refusal", async (): Promise<void> => {
    // By default half a second at first and four more tries: 500, 1000, 2000 and 4000 ms.
    const own = await download([refuse(500), refuse(502), refuse(503), refuse(504), refuse(429)]);
    assert.match(String(own.error), /request failed \(429\)/u);
    assert.deepEqual([own.asked, own.at], [[0, 500, 1500, 3500, 7500], 7500]);
    vi.setSystemTime(BEGIN);
    const capped = await download([refuse(503)], [600, 3, 500]);
    assert.deepEqual([capped.asked, capped.at], [[0, 500, 1100, 1700], 1700]);
    vi.setSystemTime(BEGIN);
    assert.deepEqual((await download([refuse(503)], [600, 0, 500])).asked, [0]);
  });

  test.each([
    ["seconds", "2", 2000],
    ["no wait", "0", 0],
    ["fractional seconds", "1.5", 40],
    ["an unreadable date", "Mon, tomorrow", 40],
    ["more seconds than the idle limit", "60", 5000],
    ["a date", new Date(BEGIN + 3000).toUTCString(), 3000],
    ["a date behind the idle limit", new Date(BEGIN + 60_000).toUTCString(), 5000],
    ["a date that is over", new Date(BEGIN - 60_000).toUTCString(), 0],
    ["a blank header", "   ", 40],
    ["a word", "soon", 40],
    ["seconds below zero", "-5", 40],
  ] as const)("waits as the host asks by %s", async (_, header, wait): Promise<void> => {
    const { bytes, asked } = await download([refuse(503, { "retry-after": header }), give(1)], [5000, 2, 40]);
    assert.deepEqual([bytes, asked], [[1], [0, wait]]);
  });

  test("ends with the reason of the caller before the request, in a pause and in the file", async (): Promise<void> => {
    const reason: Error = new Error("caller cancelled");
    for (const [after, answer, asked] of [
      [0, give(1), []],
      [25, refuse(503), [0]],
      [450, trickle([400, 800], true), [0]],
    ] as const) {
      const controller: AbortController = new AbortController();
      if (after === 0) controller.abort(reason);
      else setTimeout(() => controller.abort(reason), after);
      const told = await download([answer], [5000, 3, 2000], { signal: controller.signal });
      assert.equal(told.error, reason);
      assert.deepEqual([told.at, told.asked], [after, asked]);
      vi.setSystemTime(BEGIN);
    }
  });

  test("an answer without a body is an empty file", async (): Promise<void> => {
    assert.deepEqual((await download([() => new Response(null, { status: 204 })])).bytes, []);
  });
});

test("reads the bytes that a real host sends", async (): Promise<void> => {
  const server: Server = createServer((_request, response): void => {
    response.end(Uint8Array.of(9, 8, 7));
  });
  await new Promise<void>((resolve): void => {
    server.listen(0, "127.0.0.1", resolve);
  });
  try {
    const address = server.address();
    assert.ok(address !== null && typeof address === "object");
    const bytes: ArrayBuffer = await downloadPhotoModel(`http://127.0.0.1:${address.port}/model`, {});
    assert.deepEqual([...new Uint8Array(bytes)], [9, 8, 7]);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
