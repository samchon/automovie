import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";
import { pauseInspectorPlayhead } from "./pauseInspectorPlayhead";

test("stops a playing head where it stands and leaves a paused one as it was", () => {
  const state = initializeInspectorPlayhead();
  state.snapshot = { seconds: 1.5, durationSeconds: 4, playing: true, rate: 2, jump: 3 };
  let heard: number = 0;
  state.listeners.add((): void => {
    heard += 1;
  });
  pauseInspectorPlayhead(state);
  assert.deepEqual(state.snapshot, { seconds: 1.5, durationSeconds: 4, playing: false, rate: 2, jump: 3 });
  assert.equal(heard, 1);

  const paused = state.snapshot;
  pauseInspectorPlayhead(state);
  assert.equal(state.snapshot, paused);
  assert.equal(heard, 1);
});
