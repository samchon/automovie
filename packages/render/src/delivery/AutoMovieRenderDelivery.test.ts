import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieProductionAudioProbe } from "@automovie/interface";

import { AutoMovieRenderDelivery } from "../index";

describe("AutoMovieRenderDelivery", (): void => {
  test("lists every field in which an audio track differs from the profile, and none of a conforming one", (): void => {
    const probe: IAutoMovieProductionAudioProbe = {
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
    assert.deepEqual(AutoMovieRenderDelivery.compareAacProfile(probe), []);
    assert.deepEqual(AutoMovieRenderDelivery.compareAacProfile({ ...probe, channels: 6, sampleCount: 0 }), [
      { media: "audio", field: "sampleEntry.channels", expected: "2", observed: "6" },
      { media: "audio", field: "sampleCount", expected: "true", observed: "false" },
    ]);
  });
});
