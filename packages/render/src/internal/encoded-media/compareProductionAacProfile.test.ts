import assert from "node:assert/strict";
import { test } from "vitest";

import { compareProductionAacProfile } from "./compareProductionAacProfile";

test("compareProductionAacProfile lists every field that differs, and none of a conforming track", (): void => {
  const probe: Parameters<typeof compareProductionAacProfile>[0] = {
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
  assert.deepEqual(compareProductionAacProfile(probe), []);
  assert.deepEqual(compareProductionAacProfile({ ...probe, channels: 6, sampleCount: 0 }), [
    { media: "audio", field: "sampleEntry.channels", expected: "2", observed: "6" },
    { media: "audio", field: "sampleCount", expected: "true", observed: "false" },
  ]);
});
