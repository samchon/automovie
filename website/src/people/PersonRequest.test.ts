import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { FigureWork, type IFigureWork } from "./FigureWork";
import { PersonRequest } from "./PersonRequest";

function observe() {
  const canvas = Object.assign(new EventTarget(), { dataset: {} }) as HTMLCanvasElement;
  const events: {
    request: number; state: string; started: number; now: number;
    received?: number; copied?: number; frameMs?: number; displayMs?: number; work?: IFigureWork;
  }[] = [];
  canvas.addEventListener("automovie:person", (event) => events.push((event as CustomEvent).detail));
  return { canvas, events };
}

test("display time starts at construction completion and canvas copy excludes readiness publication", () => {
  const { canvas, events } = observe();
  const input = { sex: "male", age: 30, height: 175, weight: 76 } as const;
  let clock = 12;
  vi.stubGlobal("performance", { now: () => clock });
  try {
    const request = new PersonRequest(0, "cast").select(canvas, input, 10);
    clock = 35;
    request.receive(new FigureWork(), 24);
    clock = 65;
    request.finish(canvas, { copied: 61 }, () => {
      assert.equal(canvas.dataset.frame, "1");
      assert.equal(events.some(({ state }) => state === "ready"), false);
      clock = 95;
    });
    const ready = events.at(-1)!;
    assert.deepEqual([ready.displayMs, ready.frameMs, ready.now], [37, 51, 95]);
    assert.deepEqual([ready.received, ready.copied], [24, 61]);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("switching back to a cast member discards a pending copy and its construction timing", () => {
  const { canvas, events } = observe();
  const figure = { sex: "male", age: 30, height: 175, weight: 76 } as const;
  const local = new PersonRequest(1, figure, 1);
  local.receive(new FigureWork(), 3);
  const cast = local.select(canvas, "cast", 4);
  local.finish(canvas, { copied: 5 }, () => assert.fail("published stale copy"));
  cast.finish(canvas, { copied: 7 }, () => {});
  assert.deepEqual(events.map(({ state }) => state), ["cancelled", "pending", "ready"]);
  assert.equal(canvas.dataset.frame, "2");
  assert.deepEqual(events.map(({ frameMs }) => frameMs), [undefined, undefined, 3]);
  assert.ok(events.every((event) => !("displayMs" in event)));
  assert.equal(events.at(-1)!.work, undefined);
});

test("a pending cast selection keeps one start and a visible repeat contributes no frame", () => {
  const { canvas, events } = observe();
  const selected = new PersonRequest(0, "first");
  selected.finish(canvas, { copied: 0 }, () => {});
  const next = selected.select(canvas, "next", 1);
  assert.equal(next.select(canvas, "next", 2), next);
  next.finish(canvas, { copied: 2.5 }, () => assert.equal(canvas.dataset.frame, "1"));
  assert.equal(next.select(canvas, "next", 3), next);
  next.finish(canvas, { copied: 4 }, () => assert.fail("published twice"));
  assert.deepEqual(events.map((event) => event.state), ["ready", "pending", "shared", "ready", "unchanged"]);
  const frames = events.filter((event) => "frameMs" in event);
  assert.equal(frames.length, 1);
  assert.equal(frames[0]!.started, 1);
  assert.equal(frames[0]!.frameMs, 1.5);
});

test("identical measurements and undo still request a fresh local build", () => {
  const { canvas, events } = observe();
  const input = { sex: "male", age: 30, height: 175, weight: 76 } as const;
  const cast = new PersonRequest(0, "cast");
  cast.finish(canvas, { copied: 0 }, () => {});
  const first = cast.select(canvas, input, 1);
  const again = first.select(canvas, input, 2);
  assert.notEqual(again, first);
  first.finish(canvas, { copied: 2 }, () => assert.fail("published a cancelled build"));
  again.finish(canvas, { copied: 2.5 }, () => {});
  const retry = again.select(canvas, input, 3);
  const edit = retry.select(canvas, { ...input, height: 176 }, 4);
  const undo = edit.select(canvas, input, 5);
  undo.finish(canvas, { copied: 6 }, () => {});
  assert.deepEqual(events.filter(({ state }) => state === "pending").map(({ request }) => request), [1, 2, 3, 4, 5]);
  assert.deepEqual(events.filter((event) => "frameMs" in event).map(({ started }) => started), [2, 5]);
});

test("refused 175 and 176 cm fits produce no frame and only the current successful copy is timed", () => {
  const { canvas, events } = observe();
  const adult = { sex: "male", age: 30, height: 175, weight: 76 } as const;
  let request = new PersonRequest(0, "cast");
  request.finish(canvas, "failed", () => {});
  for (const height of [175, 176]) {
    request = request.select(canvas, { ...adult, height }, performance.now());
    const work = new FigureWork();
    work.failedAt = "scene";
    request.receive(work, performance.now());
    request.finish(canvas, "failed", () => {});
    request.finish(canvas, { copied: performance.now() }, () => assert.fail("published a refused fit"));
  }
  assert.equal(canvas.dataset.frame, undefined);
  assert.deepEqual(events.filter((event) => event.state === "failed").map((event) => event.request), [0, 1, 2]);
  assert.equal(events.filter((event) => "frameMs" in event).length, 0);
  assert.equal(events.filter((event) => "displayMs" in event).length, 0);
  assert.equal(events.filter((event) => event.work?.failedAt === "scene").length, 2);
  const cancelled = request.select(canvas, { ...adult }, performance.now());
  const current = cancelled.select(canvas, { ...adult, height: 177 }, performance.now());
  cancelled.finish(canvas, { copied: performance.now() }, () => assert.fail("published a superseded fit"));
  current.receive(new FigureWork(), performance.now());
  current.finish(canvas, { copied: performance.now() }, () => assert.equal(canvas.dataset.frame, "4"));
  assert.deepEqual(events.filter((event) => "frameMs" in event).map((event) => event.request), [4]);
  assert.deepEqual(events.filter((event) => "displayMs" in event).map((event) => event.request), [4]);
  assert.ok(events.at(-1)!.displayMs! <= events.at(-1)!.frameMs!);
});
