import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieSequenceRenderFrame,
} from "@automovie/interface";

import { describeFrames } from "../capture-guides/describeFrames";
import { frameSamples } from "./frameSamples";
import { createTestProduction } from "../test/engine/createTestProduction";
import { createTestSchedule } from "../test/engine/createTestSchedule";

test("names every frame and reads its live shot clock in one sweep", () => {
  const schedule = createTestSchedule(createTestProduction([
    { shot: "a", duration: 1 },
    { shot: "b", duration: 0.5, dissolve: 0.5 },
    { shot: "c", duration: 1 },
  ], 4), [4, 2, 4], [
    { entry: 2, from: "b", to: "c", kind: "crossDissolve", start: 1.5, end: 2, duration: 0.5 },
  ]);
  const frames: IAutoMovieSequenceRenderFrame[] = frameSamples(schedule, describeFrames({ folder: "out/frames", count: 10 }));
  assert.deepEqual(
    [frames[0]!, frames[2]!, frames[5]!].map((frame: IAutoMovieSequenceRenderFrame): unknown[] => [frame.index, frame.timeSeconds, frame.path, frame.shot, frame.shotTimeSeconds, frame.blend]),
    [
      [0, 0, "out/frames/frame_0.png", "a", 0, null],
      [2, 0.5, "out/frames/frame_2.png", "a", 0.5, null],
      [5, 1.25, "out/frames/frame_5.png", "b", 0.25, null],
    ],
  );
});
