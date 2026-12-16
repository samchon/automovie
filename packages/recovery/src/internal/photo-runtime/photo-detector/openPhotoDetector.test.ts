import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IPhotoDetection } from "../../../photo/runtime/structures/IPhotoDetection";
import type { IPhotoDetectorBudget } from "../../../photo/runtime/structures/IPhotoDetectorBudget";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "../../../photo/runtime/structures/IPhotoDetectorSession";
import type { IPhotoDetectorHost } from "./IPhotoDetectorHost";
import type { IPhotoDetectorRequest } from "./IPhotoDetectorRequest";
import type { IPhotoDetectorResponse } from "./IPhotoDetectorResponse";
import type { IPhotoDetectorWorker } from "./IPhotoDetectorWorker";
import { openPhotoDetector } from "./openPhotoDetector";

/** A host whose one worker records requests and answers on command. */
interface IFakeHost extends IPhotoDetectorHost {
  requests: IPhotoDetectorRequest[];
  terminated: number;
  answer(response: IPhotoDetectorResponse): void;
  crash(): void;
}

function fakeHost(): IFakeHost {
  let answer: ((response: IPhotoDetectorResponse) => void) | null = null;
  let crash: (() => void) | null = null;
  const host: IFakeHost = {
    requests: [],
    terminated: 0,
    spawn(
      onAnswer: (response: IPhotoDetectorResponse) => void,
      onFail: () => void,
    ): IPhotoDetectorWorker {
      answer = onAnswer;
      crash = onFail;
      return {
        postMessage: (request: IPhotoDetectorRequest): void => {
          host.requests.push(request);
        },
        terminate: (): void => {
          ++host.terminated;
        },
      };
    },
    answer: (response: IPhotoDetectorResponse): void => answer!(response),
    crash: (): void => crash!(),
  };
  return host;
}

const BUDGET: IPhotoDetectorBudget = { bytes: 1 << 20, pixels: 1 << 20 };
const DETECTION: IPhotoDetection = {
  width: 4,
  height: 3,
  backend: "cpu",
  person: null,
  face: null,
};

async function opened(host: IFakeHost): Promise<IPhotoDetectorSession> {
  const pending: Promise<IPhotoDetectorResult<IPhotoDetectorSession>> =
    openPhotoDetector(host, "/models", "cpu");
  host.answer({ type: "loaded", id: 0, backend: "cpu" });
  const result: IPhotoDetectorResult<IPhotoDetectorSession> = await pending;
  assert.ok(result.success);
  return result.value;
}

describe("openPhotoDetector", () => {
  it("answers each photo by its own ordinal", async () => {
    const host: IFakeHost = fakeHost();
    const session: IPhotoDetectorSession = await opened(host);
    const first: Promise<IPhotoDetectorResult<IPhotoDetection>> = session.detect(new Blob(["a"]), BUDGET, null);
    const second: Promise<IPhotoDetectorResult<IPhotoDetection>> = session.detect(new Blob(["b"]), BUDGET, null);
    assert.deepEqual(
      host.requests.map((request: IPhotoDetectorRequest): [string, number] => [request.type, request.id]),
      [["load", 0], ["detect", 1], ["detect", 2]],
    );
    host.answer({ type: "failed", id: 2, reason: "budget", message: "too large" });
    host.answer({ type: "detected", id: 1, detection: DETECTION });
    assert.deepEqual(await first, { success: true, value: DETECTION });
    assert.deepEqual(await second, { success: false, reason: "budget", message: "too large" });
  });

  it("terminates the worker on abort and drops its late answer", async () => {
    const host: IFakeHost = fakeHost();
    const session: IPhotoDetectorSession = await opened(host);
    const controller: AbortController = new AbortController();
    const waiting: Promise<IPhotoDetectorResult<IPhotoDetection>> = session.detect(new Blob(["a"]), BUDGET, null, controller.signal);
    controller.abort();
    await assert.rejects(waiting, { name: "AbortError" });
    assert.equal(host.terminated, 1);
    host.answer({ type: "detected", id: 1, detection: DETECTION });
    await assert.rejects(session.detect(new Blob(["b"]), BUDGET, null), /closed/);
    assert.equal(host.requests.length, 2);
  });

  it("rejects waiting photos when the session closes", async () => {
    const host: IFakeHost = fakeHost();
    const session: IPhotoDetectorSession = await opened(host);
    const waiting: Promise<IPhotoDetectorResult<IPhotoDetection>> = session.detect(new Blob(["a"]), BUDGET, null);
    session.close();
    session.close();
    await assert.rejects(waiting, { name: "AbortError" });
    assert.equal(host.terminated, 1);
  });

  it("fails waiting photos when the worker crashes", async () => {
    const host: IFakeHost = fakeHost();
    const session: IPhotoDetectorSession = await opened(host);
    const waiting: Promise<IPhotoDetectorResult<IPhotoDetection>> = session.detect(new Blob(["a"]), BUDGET, null);
    host.crash();
    const result: IPhotoDetectorResult<IPhotoDetection> = await waiting;
    assert.ok(!result.success);
    assert.equal(result.reason, "worker");
    assert.equal(host.terminated, 1);
  });

  it("releases the worker when loading fails", async () => {
    const host: IFakeHost = fakeHost();
    const pending: Promise<IPhotoDetectorResult<IPhotoDetectorSession>> = openPhotoDetector(host, "/models", "webgl");
    host.answer({ type: "failed", id: 0, reason: "backend", message: "no WebGL" });
    assert.deepEqual(await pending, { success: false, reason: "backend", message: "no WebGL" });
    assert.equal(host.terminated, 1);
  });

  it("starts no worker for an aborted signal", async () => {
    const host: IFakeHost = fakeHost();
    const controller: AbortController = new AbortController();
    controller.abort();
    await assert.rejects(openPhotoDetector(host, "/models", "cpu", controller.signal), {
      name: "AbortError",
    });
    assert.equal(host.requests.length, 0);
  });
});
