import assert from "node:assert/strict";
import { test } from "vitest";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";
import { playInspectorPlayhead } from "./playInspectorPlayhead";
import { seekInspectorPlayhead } from "./seekInspectorPlayhead";
import { setInspectorPlayhead } from "./setInspectorPlayhead";
import { setInspectorPlayheadDuration } from "./setInspectorPlayheadDuration";

test("shortens the available duration without inventing a seek or running change", (): void => {
  const state: IInspectorPlayheadState = initializeInspectorPlayhead();
  setInspectorPlayhead(state, { rate: 2 });
  setInspectorPlayheadDuration(state, 6);
  seekInspectorPlayhead(state, 5);
  playInspectorPlayhead(state);
  const previous: typeof state.snapshot = state.snapshot;
  assert.throws(
    (): void => setInspectorPlayheadDuration(state, 0),
    /duration.*positive/u,
  );
  assert.equal(state.snapshot, previous);
  setInspectorPlayheadDuration(state, 4);
  const { seconds, interval, playing, rate, jump } = state.snapshot;
  assert.deepEqual([seconds, interval, playing, rate, jump], [4, [0, 4], true, 2, 1]);
});

test("keeps the part of a chosen interval the next subject has", (): void => {
  const state: IInspectorPlayheadState = initializeInspectorPlayhead();
  setInspectorPlayheadDuration(state, 10);
  setInspectorPlayhead(state, { interval: [1, 3] });
  setInspectorPlayheadDuration(state, 12);
  assert.deepEqual(state.snapshot.interval, [1, 3]);
  setInspectorPlayheadDuration(state, 2);
  assert.deepEqual(state.snapshot.interval, [1, 2]);
  // An interval that reaches the end follows it.
  setInspectorPlayheadDuration(state, 5);
  assert.deepEqual(state.snapshot.interval, [1, 5]);
  setInspectorPlayheadDuration(state, 0.5);
  assert.deepEqual(state.snapshot.interval, [0, 0.5]);
});
