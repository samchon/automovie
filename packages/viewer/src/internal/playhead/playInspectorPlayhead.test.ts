import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";
import { playInspectorPlayhead } from "./playInspectorPlayhead";

test("waits for a duration and counts a restart from the end as one jump", () => {
  const state = initializeInspectorPlayhead();
  const idle = state.snapshot;
  playInspectorPlayhead(state);
  assert.equal(state.snapshot, idle);

  state.snapshot = {
    seconds: 4, durationSeconds: 4, playing: false, rate: 2, jump: 9,
  };
  playInspectorPlayhead(state);
  assert.deepEqual(state.snapshot, {
    seconds: 0, durationSeconds: 4, playing: true, rate: 2, jump: 10,
  });
  const restarted = state.snapshot;
  playInspectorPlayhead(state);
  assert.equal(state.snapshot, restarted);
});
