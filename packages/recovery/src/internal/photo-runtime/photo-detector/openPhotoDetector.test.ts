import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IPhotoDetection } from "../../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorBudget } from "../../../photo/runtime/structures/IPhotoDetectorBudget";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "../../../photo/runtime/structures/IPhotoDetectorSession";
import { openPhotoDetector } from "./openPhotoDetector";

const BUDGET: IPhotoDetectorBudget = { bytes: 1 << 20, pixels: 1 << 20 };
const DETECTION: IPhotoDetectorResult<IPhotoDetection> = {
  success: true,
  value: { width: 4, height: 3, backend: "cpu", person: null, face: null },
};

async function opened(runtime: IPhotoDetectorSession): Promise<IPhotoDetectorSession> {
  const result: IPhotoDetectorResult<IPhotoDetectorSession> = await openPhotoDetector(
    async () => ({ success: true, value: runtime }),
  );
  assert.ok(result.success);
  return result.value;
}

describe("openPhotoDetector", () => {
  it("lets workers on their own threads progress while each keeps one active graph", async () => {
    for (const [backend, apart] of [["cpu", true], ["webgl", false], ["invented", false]] as const) {
      const events: number[] = [];
      let release!: () => void;
      const active = new Promise<void>((resolve) => { release = resolve; });
      async function worker(): Promise<IPhotoDetectorSession> {
        const result = await openPhotoDetector(async () => ({
          success: true,
          value: {
            close(): void {},
            async detect(file: Blob): Promise<IPhotoDetectorResult<IPhotoDetection>> {
              events.push(file.size);
              await active;
              return { success: true, value: { width: 4, height: 3, backend, person: null, face: null } };
            },
          },
        }), undefined, backend);
        assert.ok(result.success);
        return result.value;
      }
      const first = await worker();
      const second = await worker();
      const reads = [first, first, second].map((session, index) =>
        session.detect(new Blob(["x".repeat(index + 1)]), BUDGET, null));
      await new Promise<void>((resolve) => { setImmediate(resolve); });
      const started = events.slice();
      release();
      await Promise.all(reads);
      first.close();
      second.close();
      assert.deepEqual(started, apart ? [1, 3] : [1]);
      assert.deepEqual(events, apart ? [1, 3, 2] : [1, 2, 3]);
    }
  });

  it("serializes graph execution across subjects and recovers after a failed read", async () => {
    const events: string[] = [];
    const runtime: IPhotoDetectorSession = {
      async detect(file: Blob): Promise<IPhotoDetectorResult<IPhotoDetection>> {
        events.push("start");
        events.push(await file.text());
        if (file.size === 1) throw new Error("private image data");
        return DETECTION;
      },
      close(): void {},
    };
    const first: IPhotoDetectorSession = await opened(runtime);
    const second: IPhotoDetectorSession = await opened(runtime);
    const bad = first.detect(new Blob(["a"]), BUDGET, null);
    const good = second.detect(new Blob(["bb"]), BUDGET, null);
    const failure = await bad;
    assert.ok(!failure.success);
    assert.equal(failure.reason, "detector");
    assert.doesNotMatch(failure.message, /private/);
    assert.deepEqual(await good, DETECTION);
    assert.deepEqual(events, ["start", "a", "start", "bb"]);
    first.close();
    second.close();
  });

  it("abandons queued reads immediately but disposes only after the active read", async () => {
    const controller: AbortController = new AbortController();
    let release!: () => void;
    const active = new Promise<void>((resolve) => { release = resolve; });
    let start!: () => void;
    const started = new Promise<void>((resolve) => { start = resolve; });
    const events: string[] = [];
    const session = await opened({
      async detect() {
        events.push("start");
        start();
        await active;
        events.push("finish");
        return DETECTION;
      },
      close(): void { events.push("dispose"); },
    });
    const waiting = session.detect(new Blob(), BUDGET, null);
    const queued = session.detect(new Blob(), BUDGET, null, controller.signal);
    await started;
    controller.abort();
    session.close();
    await Promise.all([waiting, queued].map((read) => assert.rejects(read, { name: "AbortError" })));
    assert.deepEqual(events, ["start"]);
    release();
    await assert.rejects(session.detect(new Blob(), BUDGET, null), /closed/);
    const next = await opened({ detect: async () => DETECTION, close(): void {} });
    assert.deepEqual(events, ["start", "finish", "dispose"]);
    next.close();
  });

  it("releases a detector that finishes loading after cancellation", async () => {
    const controller = new AbortController();
    let disposed: number = 0;
    const pending = openPhotoDetector(async () => {
      controller.abort();
      return {
        success: true,
        value: { detect: async () => DETECTION, close(): void { ++disposed; } },
      };
    }, controller.signal);
    await assert.rejects(pending, { name: "AbortError" });
    const next = await opened({ detect: async () => DETECTION, close(): void {} });
    assert.equal(disposed, 1);
    next.close();
  });

  it("reports backend failures and never loads after a prior abort", async () => {
    let calls: number = 0;
    async function load(): Promise<IPhotoDetectorResult<IPhotoDetectorSession>> {
      ++calls;
      return { success: false, reason: "backend", message: "no WebGL" };
    }
    assert.deepEqual(await openPhotoDetector(load), {
      success: false, reason: "backend", message: "no WebGL",
    });
    await assert.rejects(openPhotoDetector(load, AbortSignal.abort()), { name: "AbortError" });
    assert.equal(calls, 1);
  });
});
