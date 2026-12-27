import type { IAutoMovieMixFilmSound } from "@automovie/interface";

import { writeWave } from "./writeWave";

/**
 * Encode a WAVE file of channels that each hold their own samples.
 *
 * @param channels Samples of each channel.
 * @param sampleRate Samples per second.
 * @param samples How each sample is stored.
 * @returns RIFF/WAVE bytes.
 * @throws {Error} When the lengths of the channels are unequal, or as {@link writeWave} throws.
 */
export function encodeWave(
  channels: readonly Float32Array[],
  sampleRate: number,
  samples: IAutoMovieMixFilmSound.SampleFormat = "pcm16",
): Uint8Array {
  const frames: number = channels[0]?.length ?? 0;
  // Channels of unequal lengths share no length, which is refused as an empty one.
  const shared: number = channels.every((channel) => channel.length === frames)
    ? frames
    : 0;
  return writeWave(
    channels.map((channel) => ({ samples: channel, first: 0, step: 1 })),
    shared,
    sampleRate,
    samples,
  );
}
