import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRenderChunk, IAutoMovieRenderChunkPlan, IAutoMovieRenderSpec, IAutoMovieSequenceRenderFrame, IAutoMovieSequenceRenderPlan } from "@automovie/interface";

import { planChunkedRenderSequence } from "./planChunkedRenderSequence";

describe("planChunkedRenderSequence", (): void => {
  const SPEC: IAutoMovieRenderSpec = {
    target: "seq",
    frameFormat: { fps: 4, width: 640, height: 360 },
    toneMapping: "none",
    codec: "h264",
    pixelFormat: "yuv420p",
    crf: 20,
  };

  /** A 2.5 s plan at 4 fps written beside a dotted directory. */
  function plan(outputPath: string = "out.v2/it's.mp4"): IAutoMovieSequenceRenderPlan {
    const frames: IAutoMovieSequenceRenderFrame[] = Array.from({ length: 10 }, (_: unknown, index: number) => ({
      index,
      timeSeconds: index / 4,
      path: `plan/frame_${String(index).padStart(5, "0")}.png`,
      shot: index < 4 ? "shot:a" : "shot:b",
      shotTimeSeconds: index / 4,
      blend: null,
    }));
    return {
      target: { kind: "sequence", id: "seq" },
      sequenceFps: 24,
      renderFps: 4,
      durationSeconds: 2.5,
      frameCount: 10,
      times: frames.map((frame) => frame.timeSeconds),
      shots: [],
      transitionSpans: [],
      frames,
      frameDir: "plan",
      firstFrame: frames[0]?.path,
      lastFrame: frames[9]?.path,
      inputPattern: "plan/frame_%05d.png",
      outputPath,
      ffmpegArgs: [],
    };
  }

  test("cuts the plan into frame-atomic chunks whose frames renumber from zero", (): void => {
    const whole = plan();
    const chunked = planChunkedRenderSequence({ plan: whole, spec: SPEC, chunkFrames: 4 });
    assert.deepEqual(
      chunked.chunks.map((chunk) => [chunk.index, chunk.frameStart, chunk.frameEnd, chunk.frameCount, chunk.startSeconds, chunk.endSeconds]),
      [
        [0, 0, 4, 4, 0, 0.75],
        [1, 4, 8, 4, 1, 1.75],
        [2, 8, 10, 2, 2, 2.25],
      ],
    );
    const last = chunked.chunks[2];
    assert.ok(last !== undefined);
    assert.deepEqual(
      [last.frameDir, last.firstFrame, last.lastFrame, last.inputPattern, last.outputPath],
      ["plan/chunk_2", "plan/chunk_2/frame_00000.png", "plan/chunk_2/frame_00001.png", "plan/chunk_2/frame_%05d.png", "out.v2/it's.chunk_2.mp4"],
    );
    assert.deepEqual(
      last.frames.map((frame) => [frame.index, frame.path, frame.shot, frame.timeSeconds]),
      [
        [0, "plan/chunk_2/frame_00000.png", "shot:b", 2],
        [1, "plan/chunk_2/frame_00001.png", "shot:b", 2.25],
      ],
    );
    // The whole plan's frames are not renumbered in place.
    assert.equal(whole.frames[8]?.index, 8);
    assert.deepEqual([chunked.chunkCount, chunked.frameCount, chunked.passManifests], [3, 10, undefined]);
  });

  test("lists every chunk for concatenation by its quoted base name, in order", (): void => {
    const { reassembly } = planChunkedRenderSequence({ plan: plan(), spec: SPEC, chunkFrames: 4 });
    assert.deepEqual(reassembly.concatListLines, [
      "file 'it'\\''s.chunk_0.mp4'",
      "file 'it'\\''s.chunk_1.mp4'",
      "file 'it'\\''s.chunk_2.mp4'",
    ]);
    assert.deepEqual(reassembly.ffmpegArgs, [
      "-y", "-f", "concat", "-safe", "0", "-i", "out.v2/it's.mp4.concat.txt", "-c", "copy", "out.v2/it's.mp4",
    ]);
  });

  test("keeps extensionless Windows chunks beside their concat list under a dotted directory", (): void => {
    const { reassembly }: IAutoMovieRenderChunkPlan = planChunkedRenderSequence({ plan: plan("C:\\out.v2\\film"), spec: SPEC, chunkFrames: 10 });
    assert.deepEqual(reassembly.concatListLines, ["file 'film.chunk_0'"]);
  });

  test("plans per-chunk pass outputs and one manifest per pass", (): void => {
    const chunked = planChunkedRenderSequence({ plan: plan(), spec: SPEC, chunkFrames: 4, passes: ["depth"] });
    assert.deepEqual(
      chunked.passManifests?.map((manifest) => [manifest.pass, manifest.chunkFrameDirs, manifest.frameCount]),
      [["depth", ["plan/chunk_0", "plan/chunk_1", "plan/chunk_2"], 10]],
    );
    assert.deepEqual(
      chunked.chunks.map((chunk: IAutoMovieRenderChunk): string | undefined => chunk.passOutputs?.[0]?.lastFrame),
      ["plan/chunk_0/frame_00003.depth.png", "plan/chunk_1/frame_00003.depth.png", "plan/chunk_2/frame_00001.depth.png"],
    );
  });

  test("refuses a chunk size that is not positive", (): void => {
    assert.throws((): unknown => planChunkedRenderSequence({ plan: plan(), spec: SPEC, chunkFrames: 0 }), {
      message: "chunkFrames must be a positive integer, but was 0",
    });
  });
});
