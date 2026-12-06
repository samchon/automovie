import type {
  IAutoMovieRenderSpec,
  IAutoMovieSequence,
  IAutoMovieSequenceRenderAndSeeResult,
  IAutoMovieShot,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renderChunkedSequenceAndSee } from "./renderChunkedSequenceAndSee";

const SHOT: IAutoMovieShot = {
  id: "a",
  name: null,
  scene: "scene",
  camera: "camera",
  cameraMotion: null,
  performances: [],
  objectMotions: [],
  duration: 1,
};

const SEQUENCE: IAutoMovieSequence = {
  id: "seq",
  name: "seq",
  fps: 30,
  shots: [{ shot: "a", trim: null, transition: null }],
};

const SPEC: IAutoMovieRenderSpec = {
  target: "seq",
  frameFormat: { fps: 2, width: 64, height: 36 },
  toneMapping: "none",
  codec: "h264",
  pixelFormat: "yuv420p",
  crf: 20,
};

describe("renderAndSee (sequence)", (): void => {
  test("captures the planned frames, encodes once and reports the cut it rendered", async (): Promise<void> => {
    const events: string[] = [];
    const result: IAutoMovieSequenceRenderAndSeeResult = await renderChunkedSequenceAndSee({
      sequence: SEQUENCE,
      shots: [SHOT],
      spec: SPEC,
      frameDir: "dir",
      outputPath: "out.mp4",
      adapters: {
        captureFrame: async (frame): Promise<string> => {
          events.push(`capture ${frame.index} ${frame.timeSeconds}`);
          return `captured/${frame.index}`;
        },
        encode: async (args: string[], output: string): Promise<string> => {
          events.push(`encode ${output} ${args.includes("dir/frame_%05d.png")}`);
          return "encoded.mp4";
        },
      },
    });
    assert.deepEqual(events, ["capture 0 0", "capture 1 0.5", "encode out.mp4 true"]);
    assert.deepEqual(result.sequence, { id: "seq", fps: 30 });
    assert.deepEqual(result.spec, SPEC);
    assert.notEqual(result.spec, SPEC);
    assert.equal(result.output, "encoded.mp4");
    assert.deepEqual(
      result.frames.map((frame) => frame.path),
      ["captured/0", "captured/1"],
    );
  });

  test("refuses before capturing when the spec names another target", async (): Promise<void> => {
    let captured: number = 0;
    await assert.rejects(
      renderChunkedSequenceAndSee({
        sequence: SEQUENCE,
        shots: [SHOT],
        spec: { ...SPEC, target: "other" },
        frameDir: "dir",
        outputPath: "out.mp4",
        adapters: {
          captureFrame: async (): Promise<string> => `${++captured}`,
          encode: async (): Promise<string> => "",
        },
      }),
      /must equal sequence "seq"/,
    );
    assert.equal(captured, 0);
  });
});
