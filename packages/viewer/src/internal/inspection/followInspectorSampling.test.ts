import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import { followInspectorSampling } from "./followInspectorSampling";

test("plays an evenly sampled range inside the subject, and keeps it for single seconds", (): void => {
  const playhead: AutoMovieViewerInspectorPlayhead =
    new AutoMovieViewerInspectorPlayhead();
  playhead.setDuration(6);
  followInspectorSampling(playhead, {
    sampling: { kind: "even", from: 1, to: 3, rate: 2 },
  });
  assert.deepEqual(playhead.getSnapshot().interval, [1, 3]);
  followInspectorSampling(playhead, {
    sampling: { kind: "at", seconds: [5] },
  });
  assert.deepEqual(playhead.getSnapshot().interval, [1, 3]);
  for (const to of [null, 99]) {
    followInspectorSampling(playhead, {
      sampling: { kind: "even", from: 2, to, rate: 2 },
    });
    assert.deepEqual(playhead.getSnapshot().interval, [2, 6]);
  }
  followInspectorSampling(playhead, {
    sampling: { kind: "even", from: 7, to: 9, rate: 2 },
  });
  assert.deepEqual(playhead.getSnapshot().interval, [2, 6]);
});
