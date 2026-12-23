import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAuditEncodedPresentationExpected,
  IAutoMovieAuditEncodedPresentationProbe,
} from "@automovie/interface";

import { auditEncodedPresentation } from "./auditEncodedPresentation";
import { compareEncodedPresentation } from "./compareEncodedPresentation";

type IStream = IAutoMovieAuditEncodedPresentationProbe.IStream;

/** Two seconds of 640 by 360 H.264 at 24 fps, on a 1/12800 clock. */
const VIDEO: IStream = {
  codec_type: "video",
  codec_name: "h264",
  width: 640,
  height: 360,
  avg_frame_rate: "24/1",
  time_base: "1/12800",
  duration_ts: 25_600,
  start_time: "0.000000",
};

/** Two seconds of stereo AAC at 48 kHz, on its sample clock. */
const AUDIO: IStream = {
  codec_type: "audio",
  codec_name: "aac",
  sample_rate: "48000",
  channels: 2,
  time_base: "1/48000",
  duration_ts: "96000",
  start_time: "0",
};

const PICTURES: IAutoMovieAuditEncodedPresentationExpected.IPictures = {
  kind: "video",
  codec: "h264",
  width: 640,
  height: 360,
  frameRate: { numerator: 24, denominator: 1 },
};

const SOUND: IAutoMovieAuditEncodedPresentationExpected.ISound = {
  kind: "audio",
  codec: "aac",
  sampleRate: 48_000,
  channels: 2,
};

const EXPECTED: IAutoMovieAuditEncodedPresentationExpected = {
  duration: { numerator: 2, denominator: 1 },
  streams: [PICTURES, SOUND],
};

/** The facts of a file that differ from an order. */
function differing(
  streams: readonly IStream[],
  expected: IAutoMovieAuditEncodedPresentationExpected = EXPECTED,
): string[] {
  return compareEncodedPresentation({ streams }, expected).map(({ path }): string => path);
}

describe("auditEncodedPresentation", (): void => {
  test("accepts the ordered streams in either order", (): void => {
    auditEncodedPresentation({ streams: [VIDEO, AUDIO] }, EXPECTED);
    auditEncodedPresentation({ streams: [AUDIO, VIDEO] }, EXPECTED);
    auditEncodedPresentation({ streams: [{ ...VIDEO, avg_frame_rate: "48/2" }, AUDIO] }, EXPECTED);
  });

  test("counts the frames of a film at 24000/1001", (): void => {
    const film: IStream = { ...VIDEO, avg_frame_rate: "24000/1001", time_base: "1/24000", duration_ts: 240 * 1001 };
    const order: IAutoMovieAuditEncodedPresentationExpected = {
      duration: { numerator: 240 * 1001, denominator: 24_000 },
      streams: [{ ...PICTURES, frameRate: { numerator: 24_000, denominator: 1001 } }],
    };
    auditEncodedPresentation({ streams: [film] }, order);
    assert.throws(
      (): void => auditEncodedPresentation({ streams: [{ ...film, duration_ts: 241 * 1001 }] }, order),
      /video\[0\]\.duration expected .*\(240 frames\), observed .*\(241 frames\)/u,
    );
    // A clock of milliseconds holds 10.01 s, but 250 frames only to the nearest tick.
    const long: IAutoMovieAuditEncodedPresentationExpected = { ...order, duration: { numerator: 250 * 1001, denominator: 24_000 } };
    assert.deepEqual(differing([{ ...film, time_base: "1/1000", duration_ts: 10_427 }], long), []);
    assert.deepEqual(differing([{ ...film, time_base: "1/1000", duration_ts: 10_428 }], long), ["video[0].duration"]);
  });

  test("matches a silent film and a film of another format to their own orders", (): void => {
    assert.deepEqual(differing([VIDEO], { ...EXPECTED, streams: [PICTURES] }), []);
    const surround: IStream[] = [
      { ...VIDEO, codec_name: "hevc", pix_fmt: "yuv420p10le", color_primaries: "bt2020", color_transfer: "smpte2084", color_space: "bt2020nc", color_range: "tv" },
      { ...AUDIO, channels: 6, channel_layout: "5.1" },
    ];
    assert.deepEqual(
      differing(surround, {
        ...EXPECTED,
        streams: [
          { ...PICTURES, codec: "hevc", pixelFormat: "yuv420p10le", colour: { primaries: "bt2020", transfer: "smpte2084", matrix: "bt2020nc", range: "tv" } },
          { ...SOUND, channels: 6, layout: "5.1" },
        ],
      }),
      [],
    );
    assert.deepEqual(differing(surround), ["video[0].codec", "audio[0].channels"]);
  });

  test("lets sound run past the film only by the samples the order allows", (): void => {
    const padded: IStream = { ...AUDIO, duration_ts: 96_000 + 256 };
    assert.deepEqual(differing([VIDEO, padded]), ["audio[0].duration"]);
    const order: IAutoMovieAuditEncodedPresentationExpected = { ...EXPECTED, streams: [PICTURES, { ...SOUND, trailingSamples: 1023 }] };
    assert.deepEqual(differing([VIDEO, padded], order), []);
    assert.deepEqual(differing([VIDEO, { ...AUDIO, duration_ts: 96_000 + 1024 }], order), ["audio[0].duration"]);
    assert.deepEqual(differing([VIDEO, { ...AUDIO, duration_ts: 95_999 }], order), ["audio[0].duration"]);
  });

  test("names each missing, additional and different stream", (): void => {
    const cases: [label: string, streams: IStream[], paths: string[]][] = [
      ["no sound", [VIDEO], ["audio[0]"]],
      ["two sounds", [VIDEO, AUDIO, AUDIO], ["audio[1]"]],
      ["two videos", [VIDEO, VIDEO], ["video[1]", "audio[0]"]],
      ["a subtitle", [VIDEO, AUDIO, { codec_type: "subtitle", codec_name: "mov_text", time_base: "1/1000" }], ["subtitle[0]"]],
      ["another video", [{ ...VIDEO, codec_name: "hevc", width: 641, height: 361, avg_frame_rate: "25/1" }, AUDIO], ["video[0].codec", "video[0].width", "video[0].height", "video[0].frameRate"]],
      ["another sound", [VIDEO, { ...AUDIO, codec_name: "opus", sample_rate: "44100", channels: 1 }], ["audio[0].codec", "audio[0].sampleRate", "audio[0].channels"]],
      ["a late start", [{ ...VIDEO, start_time: "0.04" }, AUDIO], ["video[0].start"]],
      ["a tick short", [{ ...VIDEO, duration_ts: 25_599 }, AUDIO], ["video[0].duration"]],
      ["a fractional duration", [VIDEO, { ...AUDIO, duration_ts: "96000.5" }], ["audio[0].duration"]],
      ["a time base that is not a ratio", [{ ...VIDEO, time_base: "0.0001" }, AUDIO], ["video[0].duration"]],
      ["a zero time base", [{ ...VIDEO, time_base: "0/12800" }, AUDIO], ["video[0].duration"]],
    ];
    for (const [label, streams, paths] of cases)
      assert.deepEqual(differing(streams), paths, label);
  });
});
