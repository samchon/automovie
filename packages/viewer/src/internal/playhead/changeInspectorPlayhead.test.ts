import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { changeInspectorPlayhead } from "./changeInspectorPlayhead";
import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";
import { pauseInspectorPlayhead } from "./pauseInspectorPlayhead";
import { subscribeInspectorPlayhead } from "./subscribeInspectorPlayhead";

test("publishes fresh snapshots before notifying current listeners in registration order", () => {
  const state = initializeInspectorPlayhead();
  const initial = state.snapshot;
  const observations: string[] = [];
  const releaseFirst = subscribeInspectorPlayhead(state, () => {
    observations.push(`first ${state.snapshot.playing}`);
    releaseSecond();
  });
  const releaseSecond = subscribeInspectorPlayhead(state, () => {
    observations.push(`second ${state.snapshot.playing}`);
  });

  changeInspectorPlayhead(state, { playing: true });
  const playing = state.snapshot;
  changeInspectorPlayhead(state, { playing: true });
  assert.equal(state.snapshot, playing);
  assert.equal(initial.playing, false);
  assert.notEqual(initial, playing);

  pauseInspectorPlayhead(state);
  releaseFirst();
  changeInspectorPlayhead(state, { seconds: 1 });
  assert.deepEqual(observations, ["first true", "second true", "first false"]);
});
