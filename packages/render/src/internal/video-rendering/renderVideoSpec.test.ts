import type { IAutoMovieRenderAdapters, IAutoMovieRenderResult, IAutoMovieRenderSpec } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renderVideoSpec } from "./renderVideoSpec";

describe("renderVideoSpec", (): void => {
  /** A 4 fps clip: its sample times are exact binary fractions. */
  const SPEC: IAutoMovieRenderSpec = {
    target: "clip",
    frameFormat: { fps: 4, width: 16, height: 16 },
    toneMapping: "none",
    codec: "h264",
    pixelFormat: "yuv420p",
    crf: 20,
  };

  /** Host adapters that log every effect and may refuse one frame. */
  function host(events: string[], refuse?: number): IAutoMovieRenderAdapters {
    return {
      captureFrame: async (seconds: number, index: number, dir: string): Promise<string> => {
        events.push(`capture ${dir} ${index} ${seconds}`);
        if (index === refuse) throw new Error("capture refused");
        await Promise.resolve();
        events.push(`done ${index}`);
        return `written-${index}.png`;
      },
      encode: async (args: string[], output: string): Promise<string> => {
        events.push(`encode ${args[args.indexOf("-i") + 1]} ${args.at(-1)} ${output}`);
        return "encoded.mp4";
      },
    };
  }

  test("captures each frame at its exact second, one after another, then encodes once", async (): Promise<void> => {
    const events: string[] = [];
    const result: IAutoMovieRenderResult = await renderVideoSpec(SPEC, 0.5, "capture", "result.mp4", host(events));
    assert.deepEqual(events, [
      "capture capture 0 0",
      "done 0",
      "capture capture 1 0.25",
      "done 1",
      "encode capture/frame_%05d.png result.mp4 result.mp4",
    ]);
    assert.deepEqual(
      [result.output, result.frameCount, result.times, result.frameDir, result.inputPattern],
      ["encoded.mp4", 2, [0, 0.25], "capture", "capture/frame_%05d.png"],
    );
    assert.deepEqual(result.frames, [
      { index: 0, timeSeconds: 0, path: "written-0.png" },
      { index: 1, timeSeconds: 0.25, path: "written-1.png" },
    ]);
  });

  test("refuses a clip without frames before any host effect", async (): Promise<void> => {
    const events: string[] = [];
    await assert.rejects(renderVideoSpec(SPEC, 0.0625, "capture", "result.mp4", host(events)), {
      message: "renderVideo requires at least one frame; fps 4 and duration 0.0625 produced zero frames",
    });
    assert.deepEqual(events, []);
  });

  test("stops at a refused capture without a later frame or an encode", async (): Promise<void> => {
    const events: string[] = [];
    await assert.rejects(renderVideoSpec(SPEC, 0.75, "capture", "result.mp4", host(events, 1)), { message: "capture refused" });
    assert.deepEqual(events, ["capture capture 0 0", "done 0", "capture capture 1 0.25"]);
  });
});
