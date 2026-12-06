import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { subscribeInspectorPlayhead } from "./subscribeInspectorPlayhead";

describe("subscribeInspectorPlayhead", (): void => {
  function idle(): IInspectorPlayheadState {
    return {
      snapshot: { seconds: 0, durationSeconds: 0, playing: false, rate: 1, jump: 0 },
      listeners: new Set<() => void>(),
    };
  }

  test("registers each listener until its own release", (): void => {
    const state: IInspectorPlayheadState = idle();
    const first = (): void => {};
    const second = (): void => {};
    const releaseFirst: () => void = subscribeInspectorPlayhead(state, first);
    subscribeInspectorPlayhead(state, second);
    assert.deepEqual([...state.listeners], [first, second]);
    releaseFirst();
    assert.deepEqual([...state.listeners], [second]);
    // A second release of the same subscription changes nothing.
    releaseFirst();
    assert.deepEqual([...state.listeners], [second]);
  });
});
