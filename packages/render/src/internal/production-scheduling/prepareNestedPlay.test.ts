import type { IAutoMovieProductionReader, IAutoMovieSequenceDisplay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import { prepareNestedPlay } from "./prepareNestedPlay";

test.each([8, 16])("indexes once for %i nested seeks and verifies every inverse", (count) => {
  let visits = 0;
  let probes = 0;
  const play = (entryId: string, shotId: string, start = 1, end = 2) => {
    const range = { start: 0, end: end - start, duration: end - start };
    return { type: "play" as const, entryId, start, end, activeStart: start, activeEnd: end,
      filler: null, play: { get shotId() { ++visits; return shotId; }, playbackRate: 1,
        transition: null, played: range.duration, central: range, trim: range } };
  };
  const layout: IAutoMovieSequenceDisplay = {
    id: "film", name: null, rate: { numerator: 24000, denominator: 1001 }, duration: 2,
    entries: [...Array.from({ length: count }, (_, i) =>
      play(String(i), String(i), i / count, (i + 1) / count)), play("first", " s ")],
    layers: [{ id: "lower", clips: [play("other", " s ")] }, { id: "upper", clips: [play("clip", "s")] }],
  };
  function mount(trim: number) {
    const reader: Pick<IAutoMovieProductionReader, "layout" | "layerClock"> = {
      layout,
      layerClock(id, time) {
        ++probes;
        const local = Math.min(1, Math.max(0, time - 1)) + (id === "clip" ? 0 : trim);
        return { success: true, value: { shotSecond: local, filmSecond: 5 + local } };
      },
    };
    const placed = preparePlacedPlay(reader);
    const resolve = prepareNestedPlay(reader, placed.first);
    return { placed, resolve };
  }
  const { placed, resolve } = mount(0);
  assert.equal(placed(1.5)?.entryId, "first");
  assert.equal(visits, 0);
  for (let i = count - 1; i >= 0; --i) {
    const time = i / count;
    assert.deepEqual(resolve(" s ", time), { entryId: "first", filmSeconds: 1 + time, exactClock: true });
  }
  assert.equal(resolve("missing", 0), null);
  assert.equal(placed.named("other")?.entryId, "other");
  assert.equal(visits, count + 3);
  assert.equal(probes, count + 2);
  assert.deepEqual(resolve("s", 0.5), { entryId: "clip", filmSeconds: 1.5, exactClock: true });
  assert.deepEqual(mount(1).resolve(" s ", 0.25), { entryId: "first", filmSeconds: 0.25, exactClock: false });
  assert.deepEqual(resolve(" s ", 0.25), { entryId: "first", filmSeconds: 1.25, exactClock: true });
  let attempts = 0;
  const retry = prepareNestedPlay({
    layerClock(_id, time) {
      if (++attempts === 2) return { success: false, value: null, errors: [] };
      const local = (time - 1) * 2;
      return { success: true, value: { shotSecond: local, filmSecond: local } };
    },
  }, placed.first);
  assert.deepEqual(retry("s", 0.5), { entryId: "clip", filmSeconds: 1.5, exactClock: false });
  assert.deepEqual(retry("s", 0.5), { entryId: "clip", filmSeconds: 1.25, exactClock: true });
  assert.equal(attempts, 6);
});
