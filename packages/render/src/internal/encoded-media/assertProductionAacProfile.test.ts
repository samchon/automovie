import type { IAutoMovieProductionAudioProbe } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertProductionAacProfile } from "./assertProductionAacProfile";

/** One second of stereo AAC-LC at 48 kHz, as a probe reads it. */
const PROBE: IAutoMovieProductionAudioProbe = {
  kind: "audio",
  container: "mp4",
  codec: "aac",
  runtimeSeconds: 1,
  channels: 2,
  sampleRate: 48_000,
  sampleCount: 47,
  primingSamples: 1_024,
  timebase: {
    movieTimescale: 1_000,
    mediaTimescale: 48_000,
    movieDuration: 1_000,
    mediaDuration: 48_128,
    edits: [],
  },
  sampleEntry: { codec: "mp4a", audioObjectType: 2, sampleRate: 48_000, channelCount: 2 },
};

describe("assertProductionAacProfile", (): void => {
  test("accepts stereo AAC-LC at 48 kHz with samples", (): void => {
    assertProductionAacProfile(PROBE);
  });

  test("names the first field that differs, with the expected and observed values", (): void => {
    const cases: [probe: IAutoMovieProductionAudioProbe, message: string][] = [
      [{ ...PROBE, sampleEntry: { ...PROBE.sampleEntry, codec: "opus" } }, "codec: expected mp4a, observed opus"],
      // HE-AAC is object type 5; the codec is checked first and still matches.
      [{ ...PROBE, sampleEntry: { ...PROBE.sampleEntry, audioObjectType: 5 } }, "audioObjectType: expected 2, observed 5"],
      [{ ...PROBE, sampleEntry: { ...PROBE.sampleEntry, sampleRate: 44_100 } }, "sampleRate: expected 48000, observed 44100"],
      [{ ...PROBE, sampleEntry: { ...PROBE.sampleEntry, channelCount: 1 } }, "channelCount: expected 2, observed 1"],
      [{ ...PROBE, channels: 6 }, "sampleEntry.channels: expected 2, observed 6"],
      [{ ...PROBE, sampleRate: 96_000 }, "sampleEntry.sampleRate: expected 48000, observed 96000"],
      [{ ...PROBE, timebase: { ...PROBE.timebase, mediaTimescale: 1_000 } }, "timebase.mediaTimescale: expected 48000, observed 1000"],
      [{ ...PROBE, sampleCount: 0 }, "sampleCount: expected true, observed false"],
      // Both a codec and a rate differ; the codec comes first.
      [{ ...PROBE, sampleRate: 1, sampleEntry: { ...PROBE.sampleEntry, codec: "x" } }, "codec: expected mp4a, observed x"],
    ];
    for (const [probe, message] of cases)
      assert.throws((): void => assertProductionAacProfile(probe), { message: `unsupported-audio-profile.${message}.` });
  });
});
