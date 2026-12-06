import type {
  IAutoMovieAuditEncodedPresentationExpected,
  IAutoMovieAuditEncodedPresentationProbe,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { auditEncodedPresentation } from "./auditEncodedPresentation";

type IStream = IAutoMovieAuditEncodedPresentationProbe.IStream;

/** Two seconds of 640 × 360 H.264 at 24 fps, on a 1/12800 clock. */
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

const EXPECTED: IAutoMovieAuditEncodedPresentationExpected = { durationSeconds: 2, width: 640, height: 360, fps: 24 };

const PROFILE: string = "Encoded presentation differs from the commissioned media profile";

const CLOCK: string = "Encoded stream has a nonzero start or an inexact commissioned duration";

describe("auditEncodedPresentation", (): void => {
  test("accepts one video and one audio stream of the commissioned profile, in either order", (): void => {
    auditEncodedPresentation({ streams: [VIDEO, AUDIO] }, EXPECTED);
    auditEncodedPresentation({ streams: [AUDIO, VIDEO] }, EXPECTED);
    // An explicit audio profile replaces the 48 kHz stereo default.
    auditEncodedPresentation(
      { streams: [VIDEO, { ...AUDIO, sample_rate: "44100", channels: 1, time_base: "1/44100", duration_ts: 88_200 }] },
      { ...EXPECTED, sampleRate: 44_100, channels: 1 },
    );
  });

  test("refuses a commission shorter than a second and any stream count but two", (): void => {
    assert.throws((): void => auditEncodedPresentation({ streams: [VIDEO, AUDIO] }, { ...EXPECTED, durationSeconds: 0.5 }), {
      message: "Invalid encoded presentation audit input",
    });
    for (const streams of [[VIDEO], [VIDEO, AUDIO, AUDIO]])
      assert.throws((): void => auditEncodedPresentation({ streams }, EXPECTED), {
        message: "Delivery requires exactly a video and an audio stream",
      });
  });

  test("refuses a stream that differs from the commissioned profile", (): void => {
    const cases: [label: string, streams: IStream[]][] = [
      ["two video streams", [VIDEO, VIDEO]],
      ["another video codec", [{ ...VIDEO, codec_name: "hevc" }, AUDIO]],
      ["another width", [{ ...VIDEO, width: 641 }, AUDIO]],
      ["another height", [{ ...VIDEO, height: 361 }, AUDIO]],
      ["another frame rate", [{ ...VIDEO, avg_frame_rate: "25/1" }, AUDIO]],
      ["an unreduced frame rate", [{ ...VIDEO, avg_frame_rate: "48/2" }, AUDIO]],
      ["another audio codec", [VIDEO, { ...AUDIO, codec_name: "opus" }]],
      ["another sample rate", [VIDEO, { ...AUDIO, sample_rate: "44100" }]],
      ["mono", [VIDEO, { ...AUDIO, channels: 1 }]],
    ];
    for (const [label, streams] of cases)
      assert.throws((): void => auditEncodedPresentation({ streams }, EXPECTED), { message: PROFILE }, label);
  });

  test("refuses a stream that starts late or lasts other than the commissioned seconds exactly", (): void => {
    const cases: [label: string, streams: IStream[]][] = [
      ["a late start", [{ ...VIDEO, start_time: "0.04" }, AUDIO]],
      // 25 599 ticks of 1/12800 fall one tick short of two seconds.
      ["a duration a tick short", [{ ...VIDEO, duration_ts: 25_599 }, AUDIO]],
      ["a fractional duration", [VIDEO, { ...AUDIO, duration_ts: "96000.5" }]],
      ["a time base that is not a ratio", [{ ...VIDEO, time_base: "0.0001" }, AUDIO]],
      ["a zero time base", [{ ...VIDEO, time_base: "0/12800" }, AUDIO]],
    ];
    for (const [label, streams] of cases)
      assert.throws((): void => auditEncodedPresentation({ streams }, EXPECTED), { message: CLOCK }, label);
  });
});
