import type { IAutoMovieCompilerExecution } from "@automovie/compiler";
import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import { afterEach, beforeEach, test, vi } from "vitest";

import { FigureReader } from "./FigureReader";

const adult = { sex: "male", age: 30, height: 175, weight: 76 } as const;
const calls: string[] = [];
let clock: number;
let outcome: "ok" | "coverage" | "exception";
let interrupt: (() => void) | undefined;
let onPaint: (() => void) | undefined;

// Keep the browser's construction and fitting sequence, replacing the expensive SDK calls.
vi.mock("@automovie/compiler", () => ({
  AutoMovieCompiler: class {
    constructor(private readonly options: { observe: IAutoMovieCompilerExecution.Observe }) {
      calls.push("open");
    }
    replace([skin]: { human: { massKg: number } }[]) {
      calls.push(`skin ${skin!.human.massKg}`);
      this.options.observe({ type: "execute", name: "human.parameterRig", entry: "figure", revision: 1 });
      clock += 2;
      return { success: true };
    }
    model = {
      product: (_input: unknown, { type }: { type: string }) => {
        calls.push(type);
        clock += 3;
        if (type === "garmentMeasurements") {
          if (interrupt) setTimeout(interrupt, 0);
          if (outcome === "exception") throw new Error("measurement failed");
          return { success: true, value: { measures: { waist: 80, hips: 90 } } };
        }
        if (type === "scene") {
          const value = { parts: [{ id: "layer.cloth" }] };
          return outcome === "coverage"
            ? { success: false, value, errors: [{ severity: "error", path: "coverage", reason: "gap", fix: "refit" }] }
            : { success: true, value };
        }
        if (onPaint) setTimeout(onPaint, 0);
        return { success: true, value: { model: { parts: [{ id: "painted" }] } } };
      },
    };
    close() { calls.push("close"); clock += 1; }
  },
}));
vi.mock("@automovie/archetypes", () => ({
  AutoMovieArchetypeUnderwear: { SPORTS_CUT: {}, draft: () => ({ layers: [{ id: "cloth" }] }) },
}));
vi.mock("@automovie/geometry", () => ({
  AutoMovieGeometryGarment: { namePart: (id: string) => `layer.${id}` },
}));
vi.mock("@automovie/human", () => ({
  AutoMovieHumanParameters: {
    fromRecord: ({ measures }: { measures: { mass: number } }) => ({ massKg: measures.mass, parameters: {} }),
  },
  AutoMovieHumanHairColor: {}, AutoMovieHumanHairCurl: {}, AutoMovieHumanHairStyle: {},
  AutoMovieHumanHairline: {}, AutoMovieHumanLowerUnderwear: {}, AutoMovieHumanSex: {}, AutoMovieHumanUpperUnderwear: {},
}));

beforeEach(() => {
  clock = 10;
  calls.length = 0;
  outcome = "ok";
  interrupt = undefined;
  onPaint = undefined;
  vi.stubGlobal("performance", { now: () => clock });
});

afterEach(() => { vi.unstubAllGlobals(); });

test("local repeats, edits and undo build and close independent figures with separate construction and delivery times", async () => {
  const reader = new FigureReader();
  const { signal } = new AbortController();
  const expected: string[] = [];
  const records = new Set();
  for (const [request, weight] of [76, 76, 81, 76].entries()) {
    const start = clock;
    const figure = { ...adult, weight };
    const pending = reader.read({ request, figure }, signal);
    figure.weight = 90;
    clock += 7;
    interrupt = () => { clock += 5; };
    const result = await pending;
    expected.push("open", `skin ${weight}`, "garmentMeasurements", "scene", "appearance", "close");
    assert.deepEqual(calls, expected);
    assert.equal(result.request, request);
    assert.deepEqual(result.model?.parts.map(({ id }) => id), ["painted", "layer.cloth"]);
    assert.equal(result.findings, "");
    assert.equal(result.work.execute, 1);
    assert.equal(result.work.computeMs, 12);
    assert.equal(result.work.roundTripMs, 24);
    assert.equal(result.received, start + 24);
    assert.equal(getEventListeners(signal, "abort").length, 0);
    records.add(result.work.queryMs);
  }
  assert.equal(records.size, 4);
});

test("supersession before loading and cancellation between stages skip obsolete work, even for the same request id", async () => {
  const reader = new FigureReader();
  const first = new AbortController();
  const input = { request: 1, figure: adult };
  const stale = reader.read(input, first.signal);
  const current = new AbortController();
  const pending = reader.read(input, current.signal);
  first.abort();
  await assert.rejects(stale, { name: "AbortError" });
  interrupt = () => current.abort(new Error("changed selection"));
  await assert.rejects(pending, /changed selection/u);
  assert.deepEqual(calls, ["open", "skin 76", "garmentMeasurements", "close"]);
  assert.equal(getEventListeners(first.signal, "abort").length, 0);
  assert.equal(getEventListeners(current.signal, "abort").length, 0);
  const { signal } = new AbortController();
  interrupt = () => reader.close();
  await assert.rejects(reader.read(input, signal), { name: "AbortError" });
  reader.close();
  assert.deepEqual(calls.slice(4), ["open", "skin 76", "garmentMeasurements", "close"]);
  assert.equal(getEventListeners(signal, "abort").length, 0);
});

test("an edit queued during paint prevents the finished model from reaching display preparation", async () => {
  const reader = new FigureReader();
  const { signal } = new AbortController();
  onPaint = () => reader.close();
  await assert.rejects(reader.read({ request: 1, figure: adult }, signal), { name: "AbortError" });
  assert.deepEqual(calls, ["open", "skin 76", "garmentMeasurements", "scene", "appearance", "close"]);
  assert.equal(getEventListeners(signal, "abort").length, 0);
});

test("fit refusal and exceptions withhold partial models, close the compiler and permit a clean retry", async () => {
  const reader = new FigureReader();
  const { signal } = new AbortController();
  outcome = "coverage";
  const fit = await reader.read({ request: 1, figure: adult }, signal);
  assert.deepEqual([fit.model, fit.work.failedAt, fit.findings], [null, "scene", "error coverage: gap refit"]);
  assert.deepEqual(calls, ["open", "skin 76", "garmentMeasurements", "scene", "close"]);
  outcome = "exception";
  const failed = await reader.read({ request: 2, figure: adult }, signal);
  assert.deepEqual([failed.model, failed.work.failedAt, failed.findings], [null, "exception", "measurement failed"]);
  assert.deepEqual(calls.slice(5), ["open", "skin 76", "garmentMeasurements", "close"]);
  assert.equal(getEventListeners(signal, "abort").length, 0);
  outcome = "ok";
  const retry = await reader.read({ request: 3, figure: adult }, signal);
  assert.deepEqual(retry.model?.parts.map(({ id }) => id), ["painted", "layer.cloth"]);
  assert.equal(retry.work.failedAt, undefined);
  assert.deepEqual(calls.slice(9), ["open", "skin 76", "garmentMeasurements", "scene", "appearance", "close"]);
});
