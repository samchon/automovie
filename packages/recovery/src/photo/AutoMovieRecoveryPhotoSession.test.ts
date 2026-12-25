import assert from "node:assert/strict";
import { afterEach, test, vi } from "vitest";

import type { IPhotoWorkerRequest } from "../internal/photo-runtime/photo-detector/IPhotoWorkerRequest";
import { AutoMovieRecoveryPhotoSession } from "./AutoMovieRecoveryPhotoSession";

const SET = { detectors: [] };

/** Stand in for the browser: `answer` replies to each message of a worker. */
function browser(answer: (request: IPhotoWorkerRequest) => unknown): IPhotoWorkerRequest[] {
  const seen: IPhotoWorkerRequest[] = [];
  vi.stubGlobal("location", new URL("https://example.org/demo/"));
  vi.stubGlobal("Worker", class extends EventTarget {
    public postMessage(request: IPhotoWorkerRequest): void {
      seen.push(request);
      queueMicrotask(() => this.dispatchEvent(new MessageEvent("message", { data: answer(request) })));
    }
    public terminate(): void {}
  });
  return seen;
}

function detection(backend: string) {
  return { success: true, value: { width: 4, height: 3, backend, instances: [], person: null, face: null } };
}

afterEach(() => { vi.unstubAllGlobals(); });

test("a backend that cannot start gives way to the host's next one, and stays away", async () => {
  const seen = browser((request) => request.type === "open"
    ? request.backend === "a" ? { success: false, reason: "backend", message: "absent" } : { success: true, value: null }
    : detection("b"));
  const session = new AutoMovieRecoveryPhotoSession("models", {}, ["a", "b"], SET);
  for (let i = 0; i < 2; ++i) {
    const result = await session.read(new Blob(["photo"]), null);
    assert.ok(result.success && result.value.backend === "b");
  }
  assert.deepEqual(seen.map((request) => request.type === "open" ? request.backend : "read"),
    ["a", "b", "read", "read"]);
  session.close();
});

test("the last backend's failure and a refused model are final", async () => {
  for (const [reason, opens] of [["backend", 2], ["model", 1]] as const) {
    const seen = browser(() => ({ success: false, reason, message: "no" }));
    const session = new AutoMovieRecoveryPhotoSession("models", {}, ["a", "b"], SET);
    assert.deepEqual(await session.read(new Blob(), null), { success: false, reason, message: "no" });
    assert.equal(seen.length, opens);
  }
});

test("a session without a backend tells it at every read", async () => {
  const seen = browser(() => ({ success: true, value: null }));
  const result = await new AutoMovieRecoveryPhotoSession("models", {}, []).read(new Blob(), null);
  assert.ok(!result.success && result.reason === "backend");
  assert.equal(seen.length, 0);
});

test("a read before the end of another tells it, and the other goes on", async () => {
  const seen = browser((request) => request.type === "open" ? { success: true, value: null } : detection("a"));
  const session = new AutoMovieRecoveryPhotoSession("models", {}, ["a"], SET);
  const first = session.read(new Blob(["one"]), null);
  const second = await session.read(new Blob(["two"]), null);
  assert.ok(!second.success && second.reason === "busy");
  assert.ok((await first).success);
  assert.ok((await session.read(new Blob(["two"]), null)).success);
  assert.equal(seen.filter((request) => request.type === "detect").length, 2);
  session.close();
});

test("only a stated byte limit refuses a file, and every region reaches the worker", async () => {
  const seen = browser((request) => request.type === "open" ? { success: true, value: null } : detection("a"));
  const file: Blob = new Blob(["four"]);
  const strict = new AutoMovieRecoveryPhotoSession("models", { bytes: 3 }, ["a"], SET);
  const refused = await strict.read(file, null);
  assert.ok(!refused.success && refused.reason === "budget");
  assert.equal(seen.length, 0);
  const open = new AutoMovieRecoveryPhotoSession("models", {}, ["a"], SET);
  const one = { left: 0, top: 0, width: 1, height: 1 };
  for (const regions of [null, one, [one, { ...one, left: 1 }]])
    assert.ok((await open.read(file, regions)).success);
  assert.deepEqual(seen.flatMap((request) => request.type === "detect" ? [request.regions.length] : []), [0, 1, 2]);
  open.close();
});
