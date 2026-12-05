import type {
  IAutoMovieRenderAdapters,
  IAutoMovieRenderResult,
  IAutoMovieRenderSpec,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import {
  rejectsError,
} from "../../../../test/src/features/internal/predicates";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderVideo } from "../index";

describe("AutoMovieRenderVideo", (): void => {
  test("AutoMovieRenderVideo.planAlphaWrap plans a copy of PNG frames into a .mov", (): void => {
    const args: string[] = AutoMovieRenderVideo.planAlphaWrap({
      frameDir: "frames",
      outputPath: "out.mov",
      frameRate: { numerator: 30, denominator: 1 },
      frameCount: 10,
    });
    function after(flag: string): string | undefined {
      return args[args.indexOf(flag) + 1];
    }
    assert.deepEqual(after("-framerate"), "30/1", "rate");
    assert.deepEqual(after("-i"), "frames/frame_%05d.png", "input");
    assert.deepEqual(after("-frames:v"), "10", "frames");
    assert.deepEqual(after("-c:v"), "copy", "codec");
    assert.equal(args.includes("-an"), true, "no audio");
    assert.deepEqual(args[args.length - 1], "out.mov", "output last");
    assert.throws(
      (): void => {
      AutoMovieRenderVideo.planAlphaWrap({
        frameDir: "frames",
        outputPath: "out.mov",
        frameRate: { numerator: 30, denominator: 1 },
        frameCount: 0,
      });
    },
      (): boolean => true,
      "no frames",
    );
  });

  test("the clip renderer awaits each frame before the next and describes the paths returned by the host", async (): Promise<void> => {
    /** A clip at four samples a second has exactly representable sample times here. */
    const CLOCK_TOLERANCE: number = 0;

    /** The capture and encode decisions the host receives for this clip. */
    const SPEC: IAutoMovieRenderSpec = {
      target: "clip",
      frameFormat: { fps: 4, width: 16, height: 16 },
      toneMapping: "none",
      codec: "h264",
      pixelFormat: "yuv420p",
      crf: 20,
    };

    const events: string[] = [];
    const captured: number[] = [];
    const adapters: IAutoMovieRenderAdapters = {
      captureFrame: async (
        seconds: number,
        index: number,
        dir: string,
      ): Promise<string> => {
        events.push(`capture ${dir} ${index}`);
        captured.push(seconds);
        await Promise.resolve();
        events.push(`done ${index}`);
        return `written-${index}.png`;
      },
      encode: async (args: string[], output: string): Promise<string> => {
        events.push(`encode ${output}`);
        assert.deepEqual(
          [args[args.indexOf("-i") + 1], args.at(-1)],
          ["capture/frame_%05d.png", "result.mp4"],
          "encoder source and destination",
        );
        return "encoded.mp4";
      },
    };
    const result: IAutoMovieRenderResult = await AutoMovieRenderVideo.render(
      SPEC,
      0.5,
      "capture",
      "result.mp4",
      adapters,
    );
    assert.deepEqual(
      events,
      [
      "capture capture 0",
      "done 0",
      "capture capture 1",
      "done 1",
      "encode result.mp4",
    ],
      "adapter order",
    );
    assert.deepEqual(
      [
        result.output,
        result.frameCount,
        result.frames.map((frame) => [frame.index, frame.path]),
      ],
      [
        "encoded.mp4",
        2,
        [
          [0, "written-0.png"],
          [1, "written-1.png"],
        ],
      ],
      "result paths and indices",
    );
    assert.equal(
      (() =>
        captured.length === 2 &&
        result.times.length === 2 &&
        [0, 0.25].every(
          (expected: number, index: number): boolean =>
            nclose(captured[index]!, expected, CLOCK_TOLERANCE) &&
            nclose(result.times[index]!, expected, CLOCK_TOLERANCE) &&
            nclose(result.frames[index]!.timeSeconds, expected, CLOCK_TOLERANCE),
        ))(),
      true,
      "sample times appear in the calls and the manifest",
    );

    events.length = 0;
    assert.equal(
      await rejectsError(
        () => AutoMovieRenderVideo.render(SPEC, 0.0625, "capture", "result.mp4", adapters),
        "zero frames",
      ),
      true,
      "empty capture refuses",
    );
    assert.deepEqual(events, [], "no empty capture effects");

    assert.equal(
      await rejectsError(
        () =>
          AutoMovieRenderVideo.render(SPEC, 0.75, "capture", "result.mp4", {
            ...adapters,
            captureFrame: async (
              seconds: number,
              index: number,
              dir: string,
            ): Promise<string> => {
              if (index === 1) throw new Error("capture refused");
              return adapters.captureFrame(seconds, index, dir);
            },
          }),
        "capture refused",
      ),
      true,
      "capture refusal propagates",
    );
    assert.deepEqual(
      events,
      [
      "capture capture 0",
      "done 0",
    ],
      "no later frame or encoding after failure",
    );
  });
});
