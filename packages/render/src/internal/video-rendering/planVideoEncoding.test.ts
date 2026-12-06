import type {
  IAutoMoviePlanVideoEncodingResult,
  IAutoMovieRenderSpec,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planVideoEncoding } from "./planVideoEncoding";

function spec(fps: number, width: number = 64, height: number = 36): IAutoMovieRenderSpec {
  return {
    target: "clip",
    frameFormat: { fps, width, height },
    toneMapping: "none",
    codec: "h264",
    pixelFormat: "yuv420p",
    crf: 20,
  };
}

function value(args: string[], flag: string): string | undefined {
  const index: number = args.indexOf(flag);
  return index < 0 ? undefined : args[index + 1];
}

describe("planVideoEncoding", (): void => {
  test("pins an integer rate, the frame count and the runtime without a soundtrack", (): void => {
    const plan: IAutoMoviePlanVideoEncodingResult = planVideoEncoding({
      spec: spec(24),
      durationSeconds: 2,
      frameDir: "frames",
      outputPath: "out.mp4",
      audio: null,
    });
    assert.equal(plan.frameCount, 48);
    assert.deepEqual(plan.frameRate, [24, 1]);
    assert.deepEqual(plan.args.slice(0, 2), ["-v", "warning"]);
    assert.equal(value(plan.args, "-framerate"), "24");
    assert.equal(value(plan.args, "-r"), "24");
    assert.equal(value(plan.args, "-i"), "frames/frame_%05d.png");
    assert.equal(value(plan.args, "-movie_timescale"), "24");
    assert.equal(value(plan.args, "-video_track_timescale"), "24");
    assert.equal(value(plan.args, "-frames:v"), "48");
    assert.equal(value(plan.args, "-map"), "0:v:0");
    assert.equal(value(plan.args, "-t"), "2");
    assert.ok(plan.args.includes("-an"));
    assert.equal(plan.args.at(-1), "out.mp4");
    assert.equal(plan.args.filter((arg: string): boolean => arg === "out.mp4").length, 1);
  });

  test("writes a fractional rate as its exact rational and the runtime in its ticks", (): void => {
    // 12.5 fps is 25/2: each frame lasts 2 ticks of a 25 Hz clock, 25 frames are 2 s.
    const plan: IAutoMoviePlanVideoEncodingResult = planVideoEncoding({
      spec: spec(12.5),
      durationSeconds: 2,
      frameDir: "f",
      outputPath: "o.mp4",
      audio: null,
    });
    assert.deepEqual(plan.frameRate, [25, 2]);
    assert.equal(value(plan.args, "-framerate"), "25/2");
    assert.equal(value(plan.args, "-r"), "25/2");
    assert.equal(value(plan.args, "-movie_timescale"), "25");
    assert.equal(value(plan.args, "-t"), "2");
  });

  test("adds the soundtrack as the second input, padded and cut as 48 kHz stereo AAC", (): void => {
    const plan: IAutoMoviePlanVideoEncodingResult = planVideoEncoding({
      spec: spec(24),
      durationSeconds: 1,
      frameDir: "f",
      outputPath: "o.mp4",
      audio: "voice.wav",
    });
    const inputs: string[] = plan.args.flatMap((arg: string, index: number): string[] =>
      arg === "-i" ? plan.args.slice(index + 1, index + 2) : [],
    );
    assert.deepEqual(inputs, ["f/frame_%05d.png", "voice.wav"]);
    const maps: string[] = plan.args.flatMap((arg: string, index: number): string[] =>
      arg === "-map" ? plan.args.slice(index + 1, index + 2) : [],
    );
    assert.deepEqual(maps, ["0:v:0", "1:a:0"]);
    const audio: [flag: string, expected: string][] = [
      ["-af", "apad"],
      ["-c:a", "aac"],
      ["-b:a", "192k"],
      ["-ar", "48000"],
      ["-ac", "2"],
    ];
    for (const [flag, expected] of audio)
      assert.equal(value(plan.args, flag), expected, flag);
    assert.equal(plan.args.includes("-an"), false);
    // The duration still cuts the padded soundtrack after the last frame.
    assert.ok(plan.args.indexOf("-t") > plan.args.indexOf("-ac"));
  });

  test("refuses a clock that is not a whole number of frames in range", (): void => {
    const clocks: [fps: number, duration: number][] = [[24, 1.01], [24, 0], [0, 1], [-24, 1], [1_000_001, 1]];
    for (const [fps, duration] of clocks)
      assert.throws(
        () => planVideoEncoding({ spec: spec(fps), durationSeconds: duration, frameDir: "f", outputPath: "o", audio: null }),
        /is not a whole number of frames from 1 to 1000000/,
        `${duration} s at ${fps} fps`,
      );
    // A million frames is the largest admitted clock.
    assert.equal(
      planVideoEncoding({ spec: spec(1), durationSeconds: 1_000_000, frameDir: "f", outputPath: "o", audio: null }).frameCount,
      1_000_000,
    );
  });

  test("refuses an odd or empty raster and a blank soundtrack path", (): void => {
    const rasters: [width: number, height: number][] = [[63, 36], [64, 35], [0, 36], [-2, 36]];
    for (const [width, height] of rasters)
      assert.throws(
        () => planVideoEncoding({ spec: spec(24, width, height), durationSeconds: 1, frameDir: "f", outputPath: "o", audio: null }),
        new RegExp(`raster of ${width}x${height} is not positive and even`),
      );
    assert.throws(
      () => planVideoEncoding({ spec: spec(24), durationSeconds: 1, frameDir: "f", outputPath: "o", audio: "  " }),
      /soundtrack path is blank/,
    );
  });
});
