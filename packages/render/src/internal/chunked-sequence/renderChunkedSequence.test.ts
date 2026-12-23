import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSequenceRenderFrame, IAutoMovieSequenceRenderPlan } from "@automovie/interface";

import { requireVideoValue } from "../test/requireVideoValue";
import { renderChunkedSequence } from "./renderChunkedSequence";

describe("renderChunkedSequence", (): void => {
  /** A resolved blend frame, passed to capture without recomputing the cut. */
  const FRAME: IAutoMovieSequenceRenderFrame = {
    index: 0,
    timeSeconds: 0,
    path: "plan/frame_00000.png",
    shot: "incoming",
    shotTimeSeconds: 0.25,
    blend: { shot: "outgoing", shotTimeSeconds: 0.75, alpha: 0.5, kind: "crossDissolve" },
  };
  const NEXT: IAutoMovieSequenceRenderFrame = { ...FRAME, index: 1, timeSeconds: 0.25, path: "plan/frame_00001.png", shotTimeSeconds: 0.5, blend: null };
  const PLAN: IAutoMovieSequenceRenderPlan = {
    target: { kind: "sequence", id: "cut" },
    sequenceFps: 4,
    renderFps: 4,
    durationSeconds: 0.5,
    frameCount: 2,
    times: [0, 0.25],
    shots: [],
    transitionSpans: [],
    frames: [FRAME, NEXT],
    frameDir: "plan",
    firstFrame: FRAME.path,
    lastFrame: NEXT.path,
    inputPattern: "plan/frame_%05d.png",
    outputPath: "planned.mp4",
    ffmpegArgs: ["-i", "plan/frame_%05d.png", "planned.mp4"],
  };

  test("captures each planned sample in order, then encodes the planned arguments once", async (): Promise<void> => {
    const events: unknown[] = [];
    const result = requireVideoValue(await renderChunkedSequence(PLAN, {
      captureFrame: async (frame: IAutoMovieSequenceRenderFrame, manifest: IAutoMovieSequenceRenderPlan): Promise<string> => {
        events.push(["capture", frame === PLAN.frames[frame.index], manifest === PLAN]);
        await Promise.resolve();
        events.push(["captured", frame.index]);
        return `actual-${frame.index}.png`;
      },
      encode: async (args: string[], output: string): Promise<string> => {
        events.push(["encode", args === PLAN.ffmpegArgs, output]);
        return "actual.mp4";
      },
    }));
    assert.deepEqual(events, [
      ["capture", true, true],
      ["captured", 0],
      ["capture", true, true],
      ["captured", 1],
      ["encode", true, "planned.mp4"],
    ]);
    assert.deepEqual([result.output, result.frameCount, result.frames.map((frame) => frame.path)], ["actual.mp4", 2, ["actual-0.png", "actual-1.png"]]);
    assert.equal(result.plan, PLAN);
    assert.equal(result.frames[0]?.blend, FRAME.blend);
    assert.equal(result.frames[0]?.shot, "incoming");
    assert.equal(FRAME.path, "plan/frame_00000.png");
  });

  test("names a refused encode and keeps the captured frames", async (): Promise<void> => {
    const result = await renderChunkedSequence(PLAN, {
      captureFrame: async (frame: IAutoMovieSequenceRenderFrame): Promise<string> => frame.path,
      encode: async (): Promise<string> => { throw new Error("no encoder"); },
    });
    assert.equal(result.success, false);
    assert.deepEqual([result.errors[0]?.kind, result.errors[0]?.reason, result.value?.times], ["encode", "no encoder", [0, 0.25]]);
  });
});
