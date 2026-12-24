import assert from "node:assert/strict";
import { test } from "vitest";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";
import { pauseInspectorPlayhead } from "./pauseInspectorPlayhead";
import { playInspectorPlayhead } from "./playInspectorPlayhead";
import { seekInspectorPlayhead } from "./seekInspectorPlayhead";
import { setInspectorPlayhead } from "./setInspectorPlayhead";
import { setInspectorPlayheadDuration } from "./setInspectorPlayheadDuration";

test("waits for a duration and starts again from the end or outside the interval", (): void => {
  const state: IInspectorPlayheadState = initializeInspectorPlayhead();
  const idle: typeof state.snapshot = state.snapshot;
  playInspectorPlayhead(state);
  assert.equal(state.snapshot, idle);

  setInspectorPlayheadDuration(state, 4);
  setInspectorPlayhead(state, { interval: [1, 3] });
  for (const second of [0.5, 3, 4]) {
    seekInspectorPlayhead(state, second);
    const { jump } = state.snapshot;
    playInspectorPlayhead(state);
    assert.equal(state.snapshot.seconds, 1);
    assert.equal(state.snapshot.playing, true);
    assert.equal(state.snapshot.jump, jump + 1);
    const started: typeof state.snapshot = state.snapshot;
    playInspectorPlayhead(state);
    assert.equal(state.snapshot, started);
    pauseInspectorPlayhead(state);
  }
});
