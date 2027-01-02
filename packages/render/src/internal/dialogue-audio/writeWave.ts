import type { IAutoMovieMixFilmSound } from "@automovie/interface";

import type { IWaveChannel } from "./IWaveChannel";

const LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

/**
 * Write a WAVE file of 16-bit whole numbers or 32-bit floating point, with the
 * plain header for one or two channels and the extensible one for more. The extensible header names no place for
 * its channels, because a layout may stand where the format has no name.
 *
 * Round nonnegative samples on a 32767 scale and negative ones on a 32768
 * scale; floating point keeps them. A `fact` chunk states the length of samples
 * that are no whole numbers, as the format asks. Refuse out-of-range amplitudes.
 *
 * @reference Microsoft, "WAVEFORMATEXTENSIBLE structure",
 *   https://learn.microsoft.com/en-us/windows/win32/api/mmreg/ns-mmreg-waveformatextensible
 * @param channels Where the samples of each channel stand.
 * @param frames Samples of each channel.
 * @param sampleRate Samples per second.
 * @param samples How each sample is stored.
 * @returns RIFF/WAVE bytes.
 * @throws {Error} When the channels are empty or exceed the RIFF limit, the rate
 *   is nonpositive or no whole number, which the header cannot state, or a
 *   sample magnitude exceeds one.
 */
export function writeWave(
  channels: readonly IWaveChannel[],
  frames: number,
  sampleRate: number,
  samples: IAutoMovieMixFilmSound.SampleFormat = "pcm16",
): Uint8Array {
  const count: number = channels.length;
  const float: boolean = samples === "float32";
  const width: number = float ? 4 : 2;
  const block: number = count * width;
  const extensible: boolean = count > 2;
  // The bytes of the format chunk, which floating point ends with a size field.
  const format: number = extensible ? 40 : float ? 18 : 16;
  const header: number = 28 + format + (float ? 12 : 0);
  if (
    frames === 0 ||
    count > 0xffff / width ||
    frames > (0xffffffff - header + 8) / block ||
    sampleRate <= 0 ||
    sampleRate !== Math.floor(sampleRate) ||
    sampleRate > 0xffffffff / block
  )
    throw new Error(`Invalid ${count === 2 ? "stereo" : `${count}-channel`} PCM length or rate`);
  const bytes: Uint8Array = new Uint8Array(header + frames * block);
  const view: DataView = new DataView(bytes.buffer);
  function tag(at: number, text: string): void {
    for (let k: number = 0; k < text.length; k++)
      bytes[at + k] = text.charCodeAt(k);
  }
  tag(0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  view.setUint32(16, format, true);
  view.setUint16(20, extensible ? 0xfffe : float ? 3 : 1, true);
  view.setUint16(22, count, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * block, true);
  view.setUint16(32, block, true);
  view.setUint16(34, 8 * width, true);
  if (extensible) {
    view.setUint16(36, 22, true);
    view.setUint16(38, 8 * width, true);
    // The mask of places at 40 stays zero. The identifier of the samples follows it.
    bytes.set(
      [float ? 3 : 1, 0, 0, 0, 0, 0, 16, 0, 128, 0, 0, 170, 0, 56, 155, 113],
      44,
    );
  }
  if (float) {
    tag(20 + format, "fact");
    view.setUint32(24 + format, 4, true);
    view.setUint32(28 + format, frames, true);
  }
  tag(header - 8, "data");
  view.setUint32(header - 4, frames * block, true);
  if (LITTLE_ENDIAN) {
    if (float) {
      // A 58-byte header lends its last two length bytes to the aligned write.
      const start: number = header - (header % 4);
      const out: Float32Array = new Float32Array(bytes.buffer, start, frames * count);
      for (let k: number = 0; k < frames; ++k) {
        const base: number = k * count;
        for (let c: number = 0; c < count; ++c) {
          const { samples: signal, first, step }: IWaveChannel = channels[c]!;
          const sample: number = signal[first + step * k]!;
          if (Math.abs(sample) > 1)
            throw new Error(`PCM amplitude ${sample} at frame ${k}, channel ${c}`);
          out[base + c] = sample;
        }
      }
      if (start !== header) {
        bytes.copyWithin(header, start, start + out.byteLength);
        view.setUint32(header - 4, frames * block, true);
      }
    } else {
      const out: Int16Array = new Int16Array(bytes.buffer, header, frames * count);
      for (let k: number = 0; k < frames; ++k) {
        const base: number = k * count;
        for (let c: number = 0; c < count; ++c) {
          const { samples: signal, first, step }: IWaveChannel = channels[c]!;
          const sample: number = signal[first + step * k]!;
          if (Math.abs(sample) > 1)
            throw new Error(`PCM amplitude ${sample} at frame ${k}, channel ${c}`);
          out[base + c] = Math.round(sample * (sample < 0 ? 32768 : 32767));
        }
      }
    }
    return bytes;
  }
  for (let k: number = 0; k < frames; ++k)
    for (let c: number = 0; c < count; ++c) {
      const { samples: signal, first, step }: IWaveChannel = channels[c]!;
      const sample: number = signal[first + step * k]!;
      if (Math.abs(sample) > 1)
        throw new Error(`PCM amplitude ${sample} at frame ${k}, channel ${c}`);
      const at: number = header + block * k + width * c;
      if (float) view.setFloat32(at, sample, true);
      else view.setInt16(at, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
    }
  return bytes;
}
