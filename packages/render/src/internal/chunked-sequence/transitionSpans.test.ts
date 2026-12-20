import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMoviePlaybackTimeline,
  IAutoMovieSequenceDisplay,
  IAutoMovieSequenceRenderFrame,
  IAutoMovieSequenceRenderTransitionSpan,
} from "@automovie/interface";

import { frameSamples } from "./frameSamples";
import { transitionSpans } from "./transitionSpans";

const sequence: IAutoMovieSequenceDisplay = {
  id: "seq",
  name: null,
  fps: 2,
  shots: [
    { shot: "a", trim: null, transition: null },
    { shot: "b", trim: null, transition: null },
    { shot: "c", trim: null, transition: { kind: "crossDissolve", duration: 0.5 } },
  ],
};
const timeline: IAutoMoviePlaybackTimeline = {
  runtime: 2.5,
  entries: [
    { entry: 0, shot: "a", start: 0, played: 1, offset: 0 },
    { entry: 1, shot: "b", start: 1, played: 1, offset: 0 },
    { entry: 2, shot: "c", start: 1.5, played: 1, offset: 0 },
  ],
};

test("spans each transition from its incoming entry's start over its duration", () => {
  const spans: IAutoMovieSequenceRenderTransitionSpan[] = transitionSpans(sequence, timeline);
  assert.deepEqual(spans, [
    { entry: 2, from: "b", to: "c", kind: "crossDissolve", start: 1.5, end: 2, duration: 0.5 },
  ]);
});

test("names every frame and reads its live shot clock in one sweep", () => {
  const frames: IAutoMovieSequenceRenderFrame[] = frameSamples(sequence, timeline, [0, 0.5, 1.25], "out/frames");
  assert.deepEqual(
    frames.map((frame: IAutoMovieSequenceRenderFrame): unknown[] => [frame.index, frame.timeSeconds, frame.path, frame.shot, frame.shotTimeSeconds, frame.blend]),
    [
      [0, 0, "out/frames/frame_00000.png", "a", 0, null],
      [1, 0.5, "out/frames/frame_00001.png", "a", 0.5, null],
      [2, 1.25, "out/frames/frame_00002.png", "b", 0.25, null],
    ],
  );
});
