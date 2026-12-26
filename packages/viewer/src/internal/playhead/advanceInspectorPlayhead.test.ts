import assert from "node:assert/strict";
import { test } from "vitest";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { advanceInspectorPlayhead } from "./advanceInspectorPlayhead";
import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";
import { playInspectorPlayhead } from "./playInspectorPlayhead";
import { seekInspectorPlayhead } from "./seekInspectorPlayhead";
import { setInspectorPlayhead } from "./setInspectorPlayhead";
import { setInspectorPlayheadDuration } from "./setInspectorPlayheadDuration";

/** A playhead at `second` of a 3 s subject, playing at half speed. */
function playFrom(second: number): IInspectorPlayheadState {
  const state: IInspectorPlayheadState = initializeInspectorPlayhead();
  setInspectorPlayheadDuration(state, 3);
  seekInspectorPlayhead(state, second);
  setInspectorPlayhead(state, { rate: 0.5 });
  playInspectorPlayhead(state);
  return state;
}

test("advances a running playhead by its rate and stops at its exact end", (): void => {
  const state: IInspectorPlayheadState = playFrom(1.25);
  const { jump } = state.snapshot;
  advanceInspectorPlayhead(state, 1.5);
  assert.equal(state.snapshot.seconds, 2);

  const moving: typeof state.snapshot = state.snapshot;
  assert.throws(
    (): void => advanceInspectorPlayhead(state, -2),
    RangeError,
  );
  assert.throws(
    (): void => advanceInspectorPlayhead(state, Number.NaN),
    RangeError,
  );
  assert.equal(state.snapshot, moving);
  advanceInspectorPlayhead(state, 10);
  assert.equal(state.snapshot.seconds, 3);
  assert.equal(state.snapshot.playing, false);
  assert.equal(state.snapshot.jump, jump);

  const stopped: typeof state.snapshot = state.snapshot;
  advanceInspectorPlayhead(state, 1);
  assert.equal(state.snapshot, stopped);
});

test("repeats a chosen interval and counts each repetition as a jump", (): void => {
  const state: IInspectorPlayheadState = playFrom(1);
  setInspectorPlayhead(state, { interval: [1, 2], mode: "loop", rate: 1 });
  const { jump } = state.snapshot;
  advanceInspectorPlayhead(state, 1.25);
  assert.equal(state.snapshot.seconds, 1.25);
  assert.equal(state.snapshot.playing, true);
  assert.equal(state.snapshot.jump, jump + 1);
});

test("shows the frames of a grid and tells nobody between them", (): void => {
  const state: IInspectorPlayheadState = playFrom(0);
  setInspectorPlayhead(state, {
    rate: 1,
    grid: { rate: { numerator: 10, denominator: 1 }, origin: 0 },
  });
  let told: number = 0;
  state.listeners.add((): void => {
    ++told;
  });
  for (let tick: number = 0; tick < 10; ++tick)
    advanceInspectorPlayhead(state, 0.021);
  assert.equal(state.snapshot.seconds, 0.2);
  assert.equal(told, 2);
});
