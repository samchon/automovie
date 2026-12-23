import assert from "node:assert/strict";
import { test } from "vitest";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";
import { playInspectorPlayhead } from "./playInspectorPlayhead";
import { seekInspectorPlayhead } from "./seekInspectorPlayhead";
import { setInspectorPlayheadDuration } from "./setInspectorPlayheadDuration";

test("clamps both ends and counts only actual seeks without stopping playback", (): void => {
  const state: IInspectorPlayheadState = initializeInspectorPlayhead();
  setInspectorPlayheadDuration(state, 3);
  seekInspectorPlayhead(state, 1);
  playInspectorPlayhead(state);
  seekInspectorPlayhead(state, 5);
  assert.equal(state.snapshot.seconds, 3);
  seekInspectorPlayhead(state, -1);
  assert.equal(state.snapshot.seconds, 0);
  assert.equal(state.snapshot.playing, true);
  assert.equal(state.snapshot.jump, 3);
  const atZero: typeof state.snapshot = state.snapshot;
  seekInspectorPlayhead(state, 0);
  assert.equal(state.snapshot, atZero);
});
