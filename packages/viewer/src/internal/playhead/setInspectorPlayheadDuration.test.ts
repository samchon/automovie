import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";
import { setInspectorPlayheadDuration } from "./setInspectorPlayheadDuration";

test("shortens the available duration without inventing a seek or running change", () => {
  const state = initializeInspectorPlayhead();
  state.snapshot = {
    seconds: 5, durationSeconds: 6, playing: true, rate: 2, jump: 3,
  };
  const previous = state.snapshot;
  assert.throws(() => setInspectorPlayheadDuration(state, 0), /duration.*positive/u);
  assert.equal(state.snapshot, previous);
  setInspectorPlayheadDuration(state, 4);
  assert.deepEqual(state.snapshot, {
    seconds: 4, durationSeconds: 4, playing: true, rate: 2, jump: 3,
  });
});
