import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";
import { setInspectorPlayheadRate } from "./setInspectorPlayheadRate";

test("changes review speed without changing the current placement", () => {
  const state = initializeInspectorPlayhead();
  state.snapshot = {
    seconds: 0.75, durationSeconds: 3, playing: true, rate: 1, jump: 5,
  };
  const previous = state.snapshot;
  assert.throws(() => setInspectorPlayheadRate(state, -1), /rate.*positive/u);
  assert.equal(state.snapshot, previous);
  setInspectorPlayheadRate(state, 0.5);
  assert.deepEqual(state.snapshot, {
    seconds: 0.75, durationSeconds: 3, playing: true, rate: 0.5, jump: 5,
  });
});
