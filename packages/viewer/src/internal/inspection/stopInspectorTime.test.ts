import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import { stopInspectorTime } from "./stopInspectorTime";

describe("stopInspectorTime", (): void => {
  function at(playing: boolean): AutoMovieViewerInspectorPlayhead.ISnapshot {
    return { seconds: 2.5, durationSeconds: 4, playing, rate: 1, jump: 0 };
  }

  test("names the stopped second only when playback has just stopped", (): void => {
    assert.deepEqual(stopInspectorTime(true, at(false)), { type: "time", seconds: 2.5 });
    assert.equal(stopInspectorTime(true, at(true)), null);
    assert.equal(stopInspectorTime(false, at(false)), null);
    assert.equal(stopInspectorTime(false, at(true)), null);
  });
});
