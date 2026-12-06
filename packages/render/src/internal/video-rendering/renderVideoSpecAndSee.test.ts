import type { IAutoMovieRenderAndSeeResult, IAutoMovieRenderSpec } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renderVideoSpecAndSee } from "./renderVideoSpecAndSee";

const SPEC: IAutoMovieRenderSpec = {
  target: "clip",
  frameFormat: { fps: 4, width: 64, height: 36 },
  toneMapping: "none",
  codec: "h264",
  pixelFormat: "yuv420p",
  crf: 20,
};

describe("renderAndSee (clip)", (): void => {
  test("captures every i / fps sample into the frame folder and reports the copy of its spec", async (): Promise<void> => {
    const captures: [number, number, string][] = [];
    const result: IAutoMovieRenderAndSeeResult = await renderVideoSpecAndSee({
      spec: SPEC,
      durationSeconds: 0.75,
      frameDir: "f",
      outputPath: "o.mp4",
      adapters: {
        captureFrame: async (time: number, index: number, dir: string): Promise<string> => {
          captures.push([time, index, dir]);
          return `${dir}/${index}.png`;
        },
        encode: async (_args: string[], output: string): Promise<string> => `done:${output}`,
      },
    });
    // 0.75 s at 4 fps covers 0, 0.25 and 0.5 s.
    assert.deepEqual(captures, [
      [0, 0, "f"],
      [0.25, 1, "f"],
      [0.5, 2, "f"],
    ]);
    assert.equal(result.durationSeconds, 0.75);
    assert.equal(result.output, "done:o.mp4");
    assert.deepEqual(result.spec, SPEC);
    assert.notEqual(result.spec, SPEC);
  });

  test("refuses a duration that yields no frame", async (): Promise<void> => {
    await assert.rejects(
      renderVideoSpecAndSee({
        spec: SPEC,
        durationSeconds: 0,
        frameDir: "f",
        outputPath: "o.mp4",
        adapters: {
          captureFrame: async (): Promise<string> => "",
          encode: async (): Promise<string> => "",
        },
      }),
      /requires at least one frame/,
    );
  });
});
