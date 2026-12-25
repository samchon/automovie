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

  test("reports a refused request with its status", async (): Promise<void> => {
    await serve((response): void => {
      response.writeHead(404).end("missing");
    }, (url) => assert.rejects(downloadPhotoModel(url, {}), /request failed \(404\)/u));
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
});
