import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieDeliveryFormat,
  IAutoMovieRenderSpec,
  IAutoMovieVideoEncodingPlan,
} from "@automovie/interface";

import { DELIVERY_FORMATS } from "../encoded-media/DELIVERY_FORMATS";
import { planVideoEncoding } from "./planVideoEncoding";
import { requireVideoValue } from "../test/requireVideoValue";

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
    const plan: IAutoMovieVideoEncodingPlan = requireVideoValue(planVideoEncoding({
      spec: spec(24),
      durationSeconds: 2,
      frameDir: "frames",
      outputPath: "out.mp4",
      audio: [],
    }));
    assert.equal(plan.frameCount, 48);
    assert.deepEqual(plan.frameRate, { numerator: 24, denominator: 1 });
    assert.deepEqual(plan.args.slice(0, 2), ["-v", "warning"]);
    assert.equal(value(plan.args, "-framerate"), "24");
    assert.equal(value(plan.args, "-r"), "24");
    assert.equal(value(plan.args, "-i"), "frames/frame_%02d.png");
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
    const plan: IAutoMovieVideoEncodingPlan = requireVideoValue(planVideoEncoding({
      spec: spec(12.5),
      durationSeconds: 2,
      frameDir: "f",
      outputPath: "o.mp4",
      audio: [],
    }));
    assert.deepEqual(plan.frameRate, { numerator: 25, denominator: 2 });
    assert.equal(value(plan.args, "-framerate"), "25/2");
    assert.equal(value(plan.args, "-r"), "25/2");
    assert.equal(value(plan.args, "-movie_timescale"), "25");
    assert.equal(value(plan.args, "-t"), "2");
  });

  test("adds the soundtrack as the second input, padded and cut as 48 kHz stereo AAC", (): void => {
    const plan: IAutoMovieVideoEncodingPlan = requireVideoValue(planVideoEncoding({
      spec: spec(24),
      durationSeconds: 1,
      frameDir: "f",
      outputPath: "o.mp4",
      audio: [{ source: "voice.wav" }],
    }));
    const inputs: string[] = plan.args.flatMap((arg: string, index: number): string[] =>
      arg === "-i" ? plan.args.slice(index + 1, index + 2) : [],
    );
    assert.deepEqual(inputs, ["f/frame_%02d.png", "voice.wav"]);
    const maps: string[] = plan.args.flatMap((arg: string, index: number): string[] =>
      arg === "-map" ? plan.args.slice(index + 1, index + 2) : [],
    );
    assert.deepEqual(maps, ["0:v:0", "1:a:0"]);
    const audio: IEncoderOption[] = [
      { flag: "-af", expected: "apad" },
      { flag: "-c:a", expected: "aac" },
      { flag: "-b:a", expected: "192000" },
      { flag: "-ar", expected: "48000" },
      { flag: "-ac", expected: "2" },
    ];
    for (const { flag, expected } of audio)
      assert.equal(value(plan.args, flag), expected, flag);
    assert.equal(plan.args.includes("-an"), false);
    // The duration still cuts the padded soundtrack after the last frame.
    assert.ok(plan.args.indexOf("-t") > plan.args.indexOf("-ac"));
  });

  test("muxes several sound tracks in their order, each with its role and language", (): void => {
    const audio: IAutoMovieVideoEncodingPlan["audio"] = [
      { source: "mix.wav", role: "mix", language: "eng" },
      { source: "commentary.wav", role: "commentary" },
      { source: "effects.wav" },
    ];
    const plan: IAutoMovieVideoEncodingPlan = requireVideoValue(planVideoEncoding({
      spec: spec(24), durationSeconds: 1, frameDir: "f", outputPath: "o.mp4", audio,
    }));
    const values = (flag: string): string[] =>
      plan.args.flatMap((arg: string, index: number): string[] =>
        arg === flag ? plan.args.slice(index + 1, index + 2) : [],
      );
    assert.deepEqual(plan.audio, audio);
    assert.deepEqual(values("-i").slice(1), ["mix.wav", "commentary.wav", "effects.wav"]);
    assert.deepEqual(values("-map"), ["0:v:0", "1:a:0", "2:a:0", "3:a:0"]);
    assert.deepEqual(values("-metadata:s:a:0"), ["title=mix", "language=eng"]);
    assert.deepEqual(values("-metadata:s:a:1"), ["title=commentary"]);
    assert.deepEqual(values("-metadata:s:a:2"), []);
    // One sound format for all: its options name no stream.
    assert.deepEqual(values("-c:a"), ["aac"]);
  });

  test("encodes in a stated format with its codec, colour and sound", (): void => {
    const plan = (delivery: IAutoMovieDeliveryFormat, width: number = 64): ReturnType<typeof planVideoEncoding> =>
      planVideoEncoding({ spec: { ...spec(24, width), delivery }, durationSeconds: 1, frameDir: "f", outputPath: `o.${delivery.container}`, audio: [{ source: "voice.wav" }] });
    const prores: string[] = requireVideoValue(plan(DELIVERY_FORMATS["prores-hq"])).args;
    for (const [flag, expected] of [["-c:v", "prores_ks"], ["-pix_fmt", "yuv422p10le"], ["-profile:v", "3"], ["-color_range", "tv"], ["-c:a", "pcm_s24le"]])
      assert.equal(value(prores, flag!), expected, flag);
    assert.equal(prores.includes("-crf"), false);
    assert.equal(prores.includes("-b:a"), false);
    const pq: string[] = requireVideoValue(plan({
      ...DELIVERY_FORMATS["hevc-pq"],
      video: { ...DELIVERY_FORMATS["hevc-pq"].video, light: { maximumContent: 203, maximumFrameAverage: 100 }, rate: { type: "bit-rate", average: 8_000_000, maximum: 12_000_000 }, keyFrames: 48 },
    })).args;
    for (const [flag, expected] of [["-tag:v", "hvc1"], ["-color_trc", "smpte2084"], ["-x265-params", "max-cll=203,100"], ["-b:v", "8000000"], ["-maxrate", "12000000"], ["-bufsize", "12000000"], ["-g", "48"]])
      assert.equal(value(pq, flag!), expected, flag);
    // 4:2:2 halves the width alone.
    assert.equal(plan(DELIVERY_FORMATS["prores-hq"], 63).success, false);
    // A format without sound leaves the soundtrack out.
    assert.ok(requireVideoValue(plan({ ...DELIVERY_FORMATS.av1, audio: null })).args.includes("-an"));
  });

  test("refuses a format whose parts do not go together, naming both", (): void => {
    const { h264, "hevc-pq": hevc, "prores-hq": prores, av1 } = DELIVERY_FORMATS;
    const cases: [IAutoMovieDeliveryFormat, RegExp][] = [
      [{ ...prores, container: "mp4" }, /mp4 holds no prores picture/],
      [{ ...h264, audio: prores.audio }, /mp4 holds no pcm_s24le sound/],
      [{ ...h264, video: { ...h264.video, codec: "hevc" } }, /libx264 writes h264, not hevc/],
      [{ ...av1, video: { ...av1.video, encoder: "libsvtav1", pixelFormat: "yuv444p" } }, /libsvtav1 takes no yuv444p/],
      [{ ...prores, video: { ...prores.video, rate: { type: "quality", crf: 5 } } }, /prores_ks takes no constant rate factor/],
      [{ ...hevc, video: { ...hevc.video, rate: { type: "quality", crf: 60 } } }, /from 0 to 51, not 60/],
      [{ ...h264, video: { ...h264.video, light: { maximumContent: 1, maximumFrameAverage: 1 } } }, /libx264 takes no light levels/],
      [{ ...h264, video: { ...h264.video, color: { ...h264.video.color, transfer: 99 } } }, /colour transfer 99 has no conversion/],
    ];
    for (const [delivery, reason] of cases) {
      const result = planVideoEncoding({ spec: { ...spec(24), delivery }, durationSeconds: 1, frameDir: "f", outputPath: `o.${delivery.container}`, audio: [] });
      assert.ok(!result.success);
      assert.equal(result.errors[0]?.kind, "delivery");
      assert.match(result.errors[0]?.reason ?? "", reason);
    }
    const named = planVideoEncoding({ spec: { ...spec(24), delivery: prores }, durationSeconds: 1, frameDir: "f", outputPath: "o.mp4", audio: [] });
    assert.ok(!named.success);
    assert.match(named.errors[0]?.reason ?? "", /is a mov file/);
  });

  test("accepts both exact nine-frame projections while keeping the NTSC rate", (): void => {
    const fps: number = 24000 / 1001;
    for (const durationSeconds of [9 / fps, 9009 / 24000]) {
      const result: ReturnType<typeof planVideoEncoding> = planVideoEncoding({
        spec: spec(fps), durationSeconds, frameDir: "f", outputPath: "o", audio: [],
      });
      assert.ok(result.success);
      assert.equal(result.value.frameCount, 9);
      assert.deepEqual(result.value.frameRate, { numerator: 24000, denominator: 1001 });
    }
  });

  test("refuses a clock that is not a whole number of frames, and bounds their number by nothing else", (): void => {
    const clocks: IClock[] = [
      { fps: 24, duration: 1.01 },
      { fps: 24, duration: 0 },
      { fps: 0, duration: 1 },
      { fps: -24, duration: 1 },
    ];
    for (const { fps, duration } of clocks) {
      const result: ReturnType<typeof planVideoEncoding> = planVideoEncoding({ spec: spec(fps), durationSeconds: duration, frameDir: "f", outputPath: "o", audio: [] });
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.equal(result.errors[0]?.kind, "clock");
      assert.match(
        result.errors[0]?.reason ?? "",
        /is not a whole number of frames$/,
        `${duration} s at ${fps} fps`,
      );
    }
    assert.equal(
      requireVideoValue(planVideoEncoding({ spec: spec(24), durationSeconds: 1_000_000, frameDir: "f", outputPath: "o", audio: [] })).frameCount,
      24_000_000,
    );
  });

  test("refuses an odd or empty raster and a blank soundtrack path", (): void => {
    const rasters: IRaster[] = [
      { width: 63, height: 36 },
      { width: 64, height: 35 },
      { width: 0, height: 36 },
      { width: -2, height: 36 },
    ];
    for (const { width, height } of rasters) {
      const result: ReturnType<typeof planVideoEncoding> = planVideoEncoding({ spec: spec(24, width, height), durationSeconds: 1, frameDir: "f", outputPath: "o", audio: [] });
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.equal(result.errors[0]?.kind, "raster");
      assert.match(
        result.errors[0]?.reason ?? "",
        new RegExp(`raster of ${width}x${height} is not positive and even`),
      );
    }
    const blank: ReturnType<typeof planVideoEncoding> = planVideoEncoding({ spec: spec(24), durationSeconds: 1, frameDir: "f", outputPath: "o", audio: [{ source: "voice.wav" }, { source: "  " }] });
    assert.equal(blank.success, false);
    assert.equal(blank.value, null);
    assert.equal(blank.errors[0]?.kind, "audio");
    assert.equal(blank.errors[0]?.path, "$input.audio[1].source");
    assert.match(blank.errors[0]?.reason ?? "", /soundtrack path is blank/);
  });
});

interface IEncoderOption {
  flag: string;
  expected: string;
}

interface IClock {
  fps: number;
  duration: number;
}

interface IRaster {
  width: number;
  height: number;
}
