import type {
  IAutoMovieProductionAudioAssetIdentity,
  IAutoMovieProductionAudioAssetIdentityBase,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validWaveAudioIdentity } from "./validWaveAudioIdentity";

type IWave = IAutoMovieProductionAudioAssetIdentityBase & IAutoMovieProductionAudioAssetIdentity.IWaveSource;

/** One second of legacy 16-bit mono at the mix rate, copied as it is. */
const MONO: IWave = {
  kind: "wave",
  path: "a.wav",
  digest: `sha256:${"0".repeat(64)}`,
  durationSeconds: 1,
  sourceFrames: 48_000,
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

/** One second of extensible float stereo at 44.1 kHz, folded to mono and resampled to the mix rate. */
const STEREO: IWave = {
  kind: "wave",
  path: "b.wav",
  digest: `sha256:${"1".repeat(64)}`,
  durationSeconds: 1,
  sourceFrames: 44_100,
  sampleRate: 44_100,
  channels: 2,
  sourceFormat: {
    kind: "wave",
    sampleRate: 44_100,
    header: "wave-format-extensible",
    subFormatGuid: "00000003-0000-0010-8000-00aa00389b71",
    encoding: "float-f32le",
    containerBits: 32,
    validBits: 32,
    channels: 2,
    layout: { kind: "stereo", speakers: ["front-left", "front-right"], source: "channel-mask", mask: 0x3 },
  },
  processing: { kind: "downmix-resample", outputChannels: 1, outputSampleRate: 48_000, matrix: [[0.5, 0.5]] },
};

describe("validWaveAudioIdentity", (): void => {
  test("accepts the format and mono mix a wave's rate, channels, header and encoding imply", (): void => {
    assert.deepEqual([validWaveAudioIdentity(MONO), validWaveAudioIdentity(STEREO)], [true, true]);
  });

  test("rejects a recorded format or mix that its own rate and channels do not imply", (): void => {
    const cases: [label: string, asset: IWave][] = [
      ["three channels", { ...MONO, channels: 3 }],
      ["a source rate unlike the asset's", { ...MONO, sampleRate: 44_100 }],
      ["a resample at the mix rate", { ...MONO, processing: { kind: "resample", outputChannels: 1, outputSampleRate: 48_000, matrix: [[1]] } }],
      ["a downmix without the resample across rates", { ...STEREO, processing: { kind: "downmix", outputChannels: 1, outputSampleRate: 48_000, matrix: [[0.5, 0.5]] } }],
      ["a mix to another rate", { ...MONO, processing: { kind: "copy", outputChannels: 1, outputSampleRate: 44_100, matrix: [[1]] } }],
      ["a stereo source on a mono asset", { ...STEREO, channels: 1 }],
      ["a mono copy of a stereo source", { ...STEREO, processing: MONO.processing }],
      ["a rate the RIFF header cannot hold", { ...MONO, sampleRate: 0x80000000, sourceFormat: { ...MONO.sourceFormat, sampleRate: 0x80000000 } }],
    ];
    for (const [label, asset] of cases) assert.equal(validWaveAudioIdentity(asset), false, label);
  });
});
