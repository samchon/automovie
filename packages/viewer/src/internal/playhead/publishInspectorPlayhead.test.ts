import assert from "node:assert/strict";
import { test } from "vitest";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";
import { pauseInspectorPlayhead } from "./pauseInspectorPlayhead";
import { playInspectorPlayhead } from "./playInspectorPlayhead";
import { publishInspectorPlayhead } from "./publishInspectorPlayhead";
import { setInspectorPlayheadDuration } from "./setInspectorPlayheadDuration";
import { subscribeInspectorPlayhead } from "./subscribeInspectorPlayhead";

test("publishes fresh snapshots before notifying current listeners in registration order", (): void => {
  const state: IInspectorPlayheadState = initializeInspectorPlayhead();
  setInspectorPlayheadDuration(state, 2);
  const initial: typeof state.snapshot = state.snapshot;
  const observations: string[] = [];
  const releaseFirst: () => void = subscribeInspectorPlayhead(state, (): void => {
    observations.push(`first ${state.snapshot.playing}`);
    releaseSecond();
  });
  const releaseSecond: () => void = subscribeInspectorPlayhead(state, (): void => {
    observations.push(`second ${state.snapshot.playing}`);
  });

  playInspectorPlayhead(state);
  const playing: typeof state.snapshot = state.snapshot;
  publishInspectorPlayhead(state);
  assert.equal(state.snapshot, playing);
  assert.equal(initial.playing, false);
  assert.notEqual(initial, playing);

  pauseInspectorPlayhead(state);
  releaseFirst();
  playInspectorPlayhead(state);
  assert.deepEqual(observations, ["first true", "second true", "first false"]);
});
