import type { IAutoMovieProductionAudioAssetIdentity } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalizeAudioAssets } from "./normalizeAudioAssets";

/** A two-second stereo placeholder stem at the mix rate. */
function stem(path: string): IAutoMovieProductionAudioAssetIdentity {
  return {
    kind: "placeholder-audio-stem",
    path,
    digest: `sha256:${"a".repeat(64)}`,
    durationSeconds: 2,
    sourceFrames: 96_000,
    sampleRate: 48_000,
    channels: 2,
  };
}

/** Half a second of legacy 16-bit mono at the mix rate. */
const WAVE: IAutoMovieProductionAudioAssetIdentity = {
  kind: "wave",
  path: "voice.wav",
  digest: `sha256:${"b".repeat(64)}`,
  durationSeconds: 0.5,
  sourceFrames: 24_000,
  sampleRate: 48_000,
  channels: 1,
  sourceFormat: {
    kind: "wave",
    sampleRate: 48_000,
    header: "wave-format-ex",
    subFormatGuid: null,
    encoding: "pcm-s16le",
    containerBits: 16,
    validBits: 16,
    channels: 1,
    layout: { kind: "mono", speakers: ["front-center"], source: "legacy-default", mask: null },
  },
  processing: { kind: "copy", outputChannels: 1, outputSampleRate: 48_000, matrix: [[1]] },
};

const MESSAGE = (path: string): string =>
  `Audio asset "${path}" has invalid identity, duration, sample rate, channels, or duplicate ownership.`;

describe("normalizeAudioAssets", (): void => {
  test("orders assets by path in code units and returns copies", (): void => {
    const assets: IAutoMovieProductionAudioAssetIdentity[] = [stem("b"), WAVE, stem("B"), stem("a")];
    const normalized: IAutoMovieProductionAudioAssetIdentity[] = normalizeAudioAssets(assets);
    // "B" (0x42) sorts before "a" (0x61) and "voice.wav".
    assert.deepEqual(
      normalized.map((asset: IAutoMovieProductionAudioAssetIdentity): string => asset.path),
      ["B", "a", "b", "voice.wav"],
    );
    assert.deepEqual(normalized[3], WAVE);
    assert.notEqual(normalized[3], WAVE);
    assert.deepEqual(assets.map((asset: IAutoMovieProductionAudioAssetIdentity): string => asset.path), ["b", "voice.wav", "B", "a"]);
  });

  test("reads no assets as none", (): void => {
    assert.deepEqual(normalizeAudioAssets([]), []);
  });

  test("refuses an asset whose identity, frames or ownership do not hold, naming its path", (): void => {
    const cases: [label: string, assets: IAutoMovieProductionAudioAssetIdentity[], path: string][] = [
      ["a blank path", [stem(" ")], " "],
      ["a path owned twice", [stem("a"), stem("a")], "a"],
      ["an uppercase digest", [{ ...stem("a"), digest: `sha256:${"A".repeat(64)}` }], "a"],
      ["no frames", [{ ...stem("a"), sourceFrames: 0, durationSeconds: 0 }], "a"],
      ["a fractional frame count", [{ ...stem("a"), sourceFrames: 96_000.5, durationSeconds: 96_000.5 / 48_000 }], "a"],
      ["a duration unlike frames over rate", [{ ...stem("a"), durationSeconds: 2.5 }], "a"],
      ["a placeholder at another rate", [{ ...stem("a"), sampleRate: 24_000, durationSeconds: 4 }], "a"],
      ["a mono placeholder", [{ ...stem("a"), channels: 1 }], "a"],
      ["no channels", [{ ...stem("a"), channels: 0 }], "a"],
      ["a wave whose format its rate does not imply", [{ ...WAVE, sampleRate: 24_000, durationSeconds: 1 }], "voice.wav"],
    ];
    for (const [label, assets, path] of cases)
      assert.throws((): unknown => normalizeAudioAssets(assets), { message: MESSAGE(path) }, label);
  });

  test("refuses a frame count past the exact integers", (): void => {
    const frames: number = Number.MAX_SAFE_INTEGER + 1;
    assert.throws(
      (): unknown => normalizeAudioAssets([{ ...stem("a"), sourceFrames: frames, durationSeconds: frames / 48_000 }]),
      { message: MESSAGE("a") },
    );
  });
});
