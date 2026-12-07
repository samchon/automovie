import { AutoMovieEngineText } from "@automovie/engine";
import type { IAutoMovieProductionAudioAssetIdentity } from "@automovie/interface";

import { PRODUCTION_MIX_CHANNELS } from "./PRODUCTION_MIX_CHANNELS";
import { PRODUCTION_MIX_SAMPLE_RATE } from "./PRODUCTION_MIX_SAMPLE_RATE";
import { validDigest } from "./validDigest";
import { validWaveAudioIdentity } from "./validWaveAudioIdentity";

/**
 * Copy the planned audio asset identities sorted by path, refusing any that is
 * invalid.
 *
 * Paths sort by UTF-16 code unit, so one input yields one plan on every host.
 * Throws when a path is blank or repeated, the digest is not a SHA-256 content
 * digest, the sample rate or channel count is not positive, the sample-frame
 * count is not a whole positive number counted exactly in binary64,
 * `durationSeconds` is not exactly `sourceFrames / sampleRate`, a
 * placeholder stem is not 48 kHz stereo, or a WAVE identity fails
 * `validWaveAudioIdentity`. The input is not changed.
 */
export function normalizeAudioAssets(
  assets: readonly IAutoMovieProductionAudioAssetIdentity[],
): IAutoMovieProductionAudioAssetIdentity[] {
  const paths: Set<string> = new Set();
  return [...assets]
    .sort(
      (
        left: IAutoMovieProductionAudioAssetIdentity,
        right: IAutoMovieProductionAudioAssetIdentity,
      ): number => AutoMovieEngineText.compareCodeUnits(left.path, right.path),
    )
    .map(
      (
        asset: IAutoMovieProductionAudioAssetIdentity,
      ): IAutoMovieProductionAudioAssetIdentity => {
        if (
          asset.path.trim().length === 0 ||
          paths.has(asset.path) ||
          validDigest(asset.digest) === false ||
          asset.sampleRate <= 0 ||
          asset.channels <= 0 ||
          // A sample-frame count is whole, and exact only up to 2^53.
          asset.sourceFrames <= 0 ||
          Math.trunc(asset.sourceFrames) !== asset.sourceFrames ||
          asset.sourceFrames > Number.MAX_SAFE_INTEGER ||
          asset.durationSeconds !== asset.sourceFrames / asset.sampleRate ||
          (asset.kind === "placeholder-audio-stem" &&
            (asset.sampleRate !== PRODUCTION_MIX_SAMPLE_RATE ||
              asset.channels !== PRODUCTION_MIX_CHANNELS)) ||
          (asset.kind === "wave" && validWaveAudioIdentity(asset) === false)
        )
          throw new Error(
            `Audio asset "${asset.path}" has invalid identity, duration, sample rate, channels, or duplicate ownership.`,
          );
        paths.add(asset.path);
        return structuredClone(asset);
      },
    );
}
