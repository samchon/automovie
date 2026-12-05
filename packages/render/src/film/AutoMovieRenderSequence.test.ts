import type {
  IAutoMovieRenderSpec,
  IAutoMovieSequence,
  IAutoMovieSequenceRenderFrame,
  IAutoMovieSequenceRenderPlan,
  IAutoMovieSequenceRenderResult,
  IAutoMovieShot,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderSequence } from "../index";

describe("AutoMovieRenderSequence", (): void => {
  test("planChunkedSequenceRender cuts a sequence plan into fixed-size chunks", (): void => {
    function shot(id: string, duration: number): IAutoMovieShot {
      return {
        id,
        name: null,
        scene: "scene-duel",
        camera: "cam-main",
        cameraMotion: null,
        performances: [],
        objectMotions: [],
        duration,
      };
    }

    const SEQUENCE: IAutoMovieSequence = {
      id: "seq:duel",
      name: "duel",
      fps: 24,
      shots: [
        { shot: "shot:a", trim: { start: 0, duration: 1 }, transition: null },
        { shot: "shot:b", trim: { start: 0, duration: 1.5 }, transition: null },
      ],
    };

    const SPEC: IAutoMovieRenderSpec = {
      target: SEQUENCE.id,
      frameFormat: { fps: 4, width: 640, height: 360 },
      toneMapping: "none",
      codec: "h264",
      pixelFormat: "yuv420p",
      crf: 20,
    };

    const plan: IAutoMovieSequenceRenderPlan = AutoMovieRenderSequence.plan({
      sequence: SEQUENCE,
      shots: [shot("shot:a", 2), shot("shot:b", 2)],
      spec: SPEC,
    });
    assert.deepEqual(plan.frames.length, 10, "frames");
    const chunked = AutoMovieRenderSequence.planChunked({
      plan,
      spec: SPEC,
      chunkFrames: 4,
    });
    assert.deepEqual(chunked.chunkCount, 3, "chunk count");
    assert.deepEqual(
      chunked.chunks.map((chunk): number[] => [
        chunk.frameStart,
        chunk.frameEnd,
        chunk.frameCount,
      ]),
      [
        [0, 4, 4],
        [4, 8, 4],
        [8, 10, 2],
      ],
      "ranges",
    );
    const last = chunked.chunks[2]!;
    assert.deepEqual(last.frameDir, `${plan.frameDir}/chunk_2`, "directory");
    assert.deepEqual(
      last.frames.map((frame): number => frame.index),
      [0, 1],
      "renumbered",
    );
    assert.deepEqual(
      last.firstFrame,
      `${last.frameDir}/frame_00000.png`,
      "first",
    );
    assert.deepEqual(last.lastFrame, `${last.frameDir}/frame_00001.png`, "last");
    assert.deepEqual(
      chunked.chunks[1]!.startSeconds,
      plan.frames[4]!.timeSeconds,
      "chunk 1 starts at the plan's frame 4",
    );
    assert.deepEqual(
      chunked.reassembly.concatListLines.length,
      3,
      "concat lines",
    );
    assert.equal(
      chunked.reassembly.concatListLines.every(
        (line: string, index: number): boolean =>
          line.startsWith("file '") &&
          line.includes(`chunk_${index}`) &&
          !line.includes("/") &&
          !line.includes("\\"),
      ),
      true,
      "concat lines are base names in order",
    );
    assert.deepEqual(chunked.passManifests, undefined, "no passes by default");

    const passes = AutoMovieRenderSequence.planChunked({
      plan,
      spec: SPEC,
      chunkFrames: 4,
      passes: ["depth"],
    });
    assert.deepEqual(
      passes.passManifests?.map((manifest): [string, number] => [
        manifest.pass,
        manifest.chunkFrameDirs.length,
      ]),
      [["depth", 3]],
      "manifest",
    );
    assert.deepEqual(
      passes.chunks.every((chunk): boolean => chunk.passOutputs !== undefined),
      true,
      "pass outputs",
    );
    assert.throws(
      (): void => {
      AutoMovieRenderSequence.planChunked({ plan, spec: SPEC, chunkFrames: 0 });
    },
      (): boolean => true,
      "zero chunk",
    );
  });

  test("sequence execution preserves the planned sample while reporting the frame", async (): Promise<void> => {
    /** One resolved blend frame, passed to capture without recomputing the cut. */
    const FRAME: IAutoMovieSequenceRenderFrame = {
      index: 0,
      timeSeconds: 0,
      path: "plan/frame_00000.png",
      shot: "incoming",
      shotTimeSeconds: 0.25,
      blend: {
        shot: "outgoing",
        shotTimeSeconds: 0.75,
        alpha: 0.5,
        kind: "crossDissolve",
      },
    };

    /** The next output frame, after the blend. */
    const NEXT: IAutoMovieSequenceRenderFrame = {
      ...FRAME,
      index: 1,
      timeSeconds: 0.25,
      path: "plan/frame_00001.png",
      shotTimeSeconds: 0.5,
      blend: null,
    };

    /** A manifest handed to the executor with two already resolved samples. */
    const PLAN: IAutoMovieSequenceRenderPlan = {
      target: { kind: "sequence", id: "cut" },
      sequenceFps: 4,
      renderFps: 4,
      durationSeconds: 0.5,
      frameCount: 2,
      times: [FRAME.timeSeconds, NEXT.timeSeconds],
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

    const events: string[] = [];
    const result: IAutoMovieSequenceRenderResult = await AutoMovieRenderSequence.render(
      PLAN,
      {
        captureFrame: async (
          frame: IAutoMovieSequenceRenderFrame,
          manifest: IAutoMovieSequenceRenderPlan,
        ): Promise<string> => {
          assert.equal(
            frame === PLAN.frames[frame.index] && manifest === PLAN,
            true,
            "capture uses the supplied frame and plan",
          );
          await Promise.resolve();
          events.push(`captured ${frame.index}`);
          return `actual-${frame.index}.png`;
        },
        encode: async (args: string[], output: string): Promise<string> => {
          assert.equal(
            args === PLAN.ffmpegArgs,
            true,
            "the encoder gets the planned args",
          );
          assert.deepEqual(
            output,
            "planned.mp4",
            "the encoder gets the planned output",
          );
          events.push("encoded");
          return "actual.mp4";
        },
      },
    );
    assert.deepEqual(
      events,
      [
      "captured 0",
      "captured 1",
      "encoded",
    ],
      "host order",
    );
    assert.deepEqual(
      [result.frames.map((frame): string => frame.path), result.output],
      [["actual-0.png", "actual-1.png"], "actual.mp4"],
      "actual files",
    );
    assert.deepEqual(result.frames[0]?.shot, "incoming", "preserved shot");
    assert.equal(
      result.plan === PLAN && result.frames[0]?.blend === FRAME.blend,
      true,
      "preserved provenance and blend",
    );
    assert.deepEqual(
      FRAME.path,
      "plan/frame_00000.png",
      "the planned path was not changed",
    );
  });
});
