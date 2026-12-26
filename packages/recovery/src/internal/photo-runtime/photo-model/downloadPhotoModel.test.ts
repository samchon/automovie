import assert from "node:assert/strict";
import { createServer, type Server, type ServerResponse } from "node:http";
import { describe, test } from "vitest";

import { downloadPhotoModel } from "./downloadPhotoModel";

describe("downloadPhotoModel", (): void => {
  /** Serve one answer on a free local port while the task runs. */
  async function serve<T>(
    answer: (response: ServerResponse) => void,
    task: (url: string) => Promise<T>,
  ): Promise<T> {
    const server: Server = createServer((_request, response): void => answer(response));
    await new Promise<void>((resolve): void => {
      server.listen(0, "127.0.0.1", resolve);
    });
    try {
      const address = server.address();
      assert.ok(address !== null && typeof address === "object");
      return await task(`http://127.0.0.1:${address.port}/model`);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  }

  test("reads a slow file to its end although it takes longer than the idle limit", async (): Promise<void> => {
    const bytes: ArrayBuffer = await serve((response): void => {
      let sent: number = 0;
      const timer = setInterval((): void => {
        response.write(Uint8Array.of(sent++));
        if (sent < 8) return;
        clearInterval(timer);
        response.end();
      }, 100);
    }, (url) => downloadPhotoModel(url, {}, 500));
    assert.deepEqual([...new Uint8Array(bytes)], [0, 1, 2, 3, 4, 5, 6, 7]);
  });

  test("leaves a server that stops in the middle of the file", async (): Promise<void> => {
    await serve((response): void => {
      response.write(Uint8Array.of(1));
    }, (url) => assert.rejects(downloadPhotoModel(url, {}, 100), /sent nothing for 100 milliseconds/u));
  });

  test("reports a refused request with its status without retrying", async (): Promise<void> => {
    let calls: number = 0;
    await serve((response): void => {
      ++calls;
      response.writeHead(404).end("missing");
    }, (url) => assert.rejects(downloadPhotoModel(url, {}, 500, 4, 10), /request failed \(404\)/u));
    assert.equal(calls, 1);
  });

  test("retries transient server errors until a response succeeds", async (): Promise<void> => {
    let calls: number = 0;
    const bytes: ArrayBuffer = await serve((response): void => {
      ++calls;
      if (calls < 3) {
        response.writeHead(503).end("busy");
        return;
      }
      response.writeHead(200).end(Uint8Array.of(9, 8, 7));
    }, (url) => downloadPhotoModel(url, {}, 500, 4, 10));
    assert.equal(calls, 3);
    assert.deepEqual([...new Uint8Array(bytes)], [9, 8, 7]);
  });

  test("reports the last transient status after retries are exhausted", async (): Promise<void> => {
    let calls: number = 0;
    await serve((response): void => {
      ++calls;
      response.writeHead(503).end("busy");
    }, (url) => assert.rejects(downloadPhotoModel(url, {}, 500, 2, 10), /request failed \(503\)/u));
    assert.equal(calls, 3);
  });

  test("honors numeric and HTTP-date Retry-After headers, caps at idle, and falls back on blank or invalid values", async (): Promise<void> => {
    // Numeric Retry-After exceeding idle is clamped to idle.
    let calls: number = 0;
    const startCap: number = Date.now();
    const capped: ArrayBuffer = await serve((response): void => {
      ++calls;
      if (calls === 1) {
        response.writeHead(429, { "retry-after": "60" }).end("slow down");
        return;
      }
      response.writeHead(200).end(Uint8Array.of(1));
    }, (url) => downloadPhotoModel(url, {}, 60, 2, 5));
    const capElapsed: number = Date.now() - startCap;
    assert.equal(calls, 2);
    assert.deepEqual([...new Uint8Array(capped)], [1]);
    assert.ok(capElapsed >= 40 && capElapsed < 500, `capElapsed=${capElapsed}`);

    // Blank Retry-After falls back to exponential backoff rather than tight-looping at 0 ms.
    calls = 0;
    const startBlank: number = Date.now();
    await serve((response): void => {
      ++calls;
      if (calls === 1) {
        response.writeHead(503, { "retry-after": "   " }).end("busy");
        return;
      }
      response.writeHead(200).end(Uint8Array.of(2));
    }, (url) => downloadPhotoModel(url, {}, 500, 2, 40));
    assert.equal(calls, 2);
    assert.ok(Date.now() - startBlank >= 25);

    // Invalid Retry-After falls back to exponential backoff.
    calls = 0;
    const startInvalid: number = Date.now();
    await serve((response): void => {
      ++calls;
      if (calls === 1) {
        response.writeHead(503, { "retry-after": "not-a-date" }).end("busy");
        return;
      }
      response.writeHead(200).end(Uint8Array.of(3));
    }, (url) => downloadPhotoModel(url, {}, 500, 2, 40));
    assert.equal(calls, 2);
    assert.ok(Date.now() - startInvalid >= 25);

    // RFC 9110 HTTP-date Retry-After is parsed and clamped to [0, idle].
    calls = 0;
    const pastDate: string = new Date(Date.now() - 60_000).toUTCString();
    const pastResult: ArrayBuffer = await serve((response): void => {
      ++calls;
      if (calls === 1) {
        response.writeHead(503, { "retry-after": pastDate }).end("busy");
        return;
      }
      response.writeHead(200).end(Uint8Array.of(4));
    }, (url) => downloadPhotoModel(url, {}, 500, 2, 200));
    assert.equal(calls, 2);
    assert.deepEqual([...new Uint8Array(pastResult)], [4]);

    calls = 0;
    const futureDate: string = new Date(Date.now() + 60_000).toUTCString();
    const startFuture: number = Date.now();
    await serve((response): void => {
      ++calls;
      if (calls === 1) {
        response.writeHead(503, { "retry-after": futureDate }).end("busy");
        return;
      }
      response.writeHead(200).end(Uint8Array.of(5));
    }, (url) => downloadPhotoModel(url, {}, 60, 2, 5));
    const futureElapsed: number = Date.now() - startFuture;
    assert.equal(calls, 2);
    assert.ok(futureElapsed >= 40 && futureElapsed < 500, `futureElapsed=${futureElapsed}`);
  });

  test("aborts cleanly during the retry backoff pause when the caller signal fires", async (): Promise<void> => {
    let calls: number = 0;
    const controller: AbortController = new AbortController();
    const reason: Error = new Error("caller cancelled");
    await serve((response): void => {
      ++calls;
      response.writeHead(503).end("busy");
      setTimeout((): void => controller.abort(reason), 25);
    }, (url) =>
      assert.rejects(
        downloadPhotoModel(url, { signal: controller.signal }, 5000, 3, 2000),
        (err: unknown): boolean => err === reason,
      ),
    );
    assert.equal(calls, 1);
  });
});
