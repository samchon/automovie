import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";
import { seekInspectorPlayhead } from "./seekInspectorPlayhead";

test("clamps both ends and counts only actual seeks without stopping playback", () => {
  const state = initializeInspectorPlayhead();
  state.snapshot = {
    seconds: 1, durationSeconds: 3, playing: true, rate: 1, jump: 4,
  };
  seekInspectorPlayhead(state, 5);
  assert.equal(state.snapshot.seconds, 3);
  seekInspectorPlayhead(state, -1);
  assert.deepEqual(state.snapshot, {
    seconds: 0, durationSeconds: 3, playing: true, rate: 1, jump: 6,
  });
  const atZero = state.snapshot;
  seekInspectorPlayhead(state, 0);
  assert.equal(state.snapshot, atZero);
});
