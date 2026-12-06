import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { initializeInspectorPlayhead } from "./initializeInspectorPlayhead";

describe("initializeInspectorPlayhead", (): void => {
  test("starts idle at zero seconds with no duration until a subject supplies one", (): void => {
    assert.deepEqual(initializeInspectorPlayhead().snapshot, {
      seconds: 0,
      durationSeconds: 0,
      playing: false,
      rate: 1,
      jump: 0,
    });
  });

  test("gives each playhead its own empty listener set", (): void => {
    const first = initializeInspectorPlayhead();
    const second = initializeInspectorPlayhead();
    assert.equal(first.listeners.size, 0);
    first.listeners.add((): void => {});
    assert.equal(second.listeners.size, 0);
    assert.notEqual(first.snapshot, second.snapshot);
  });
});
