import { AutoMovieRenderAudio } from "@automovie/render";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderAudio", (): void => {
  test("encodes, mixes and plans mouths through the package entry", async (): Promise<void> => {
    const one: Float32Array = new Float32Array([1]);
    assert.equal(new DataView(AutoMovieRenderAudio.encodeWavPcm16(one, one, 48_000).buffer).getInt16(44, true), 32767);
    const mixed = await AutoMovieRenderAudio.mixFilmSound({
      sound: { lines: [], cues: [], speakers: [] },
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 24,
      read: async (path: string): Promise<Uint8Array> => {
        throw new Error(`unexpected read of ${path}`);
      },
    });
    assert.deepEqual([mixed.plan.totalFrames, mixed.wav.length], [24, 44 + 48_000 * 4]);
    assert.deepEqual(
      AutoMovieRenderAudio.planDialogueMouths({ lines: [], speakers: [], frameRate: { numerator: 24, denominator: 1 } }),
      { fps: 24, lines: [] },
    );
  });
});
