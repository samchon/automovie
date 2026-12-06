import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { advanceInspectorPlayhead } from "./advanceInspectorPlayhead";
import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";

test("advances a running playhead by its rate and stops at its exact end", () => {
  const state = initializeInspectorPlayhead();
  state.snapshot = {
    seconds: 1.25, durationSeconds: 3, playing: true, rate: 0.5, jump: 7,
  };
  advanceInspectorPlayhead(state, 1.5);
  assert.deepEqual(state.snapshot, {
    seconds: 2, durationSeconds: 3, playing: true, rate: 0.5, jump: 7,
  });

  const moving = state.snapshot;
  advanceInspectorPlayhead(state, -2);
  assert.equal(state.snapshot, moving);
  advanceInspectorPlayhead(state, 10);
  assert.deepEqual(state.snapshot, {
    seconds: 3, durationSeconds: 3, playing: false, rate: 0.5, jump: 7,
  });

  const stopped = state.snapshot;
  advanceInspectorPlayhead(state, 1);
  assert.equal(state.snapshot, stopped);
});
