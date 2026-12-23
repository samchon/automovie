/**
 * Encode PCM16 WAVE, with a 44-byte header for one or two channels and the
 * extensible one of 68 bytes for more. The extensible header names no place for
 * its channels, because a layout may stand where the format has no name.
 *
 * Round nonnegative samples on a 32767 scale and negative ones on a 32768
 * scale. Refuse out-of-range amplitudes.
 *
 * @reference Microsoft, "WAVEFORMATEXTENSIBLE structure",
 *   https://learn.microsoft.com/en-us/windows/win32/api/mmreg/ns-mmreg-waveformatextensible
 * @param channels Samples of each channel.
 * @param sampleRate Samples per second.
 * @returns RIFF/WAVE bytes.
 * @throws {Error} When channel lengths are empty, unequal or exceed the RIFF
 *   limit, the rate is nonpositive, or a sample magnitude exceeds one.
 */
export function encodeWavPcm16(
  channels: readonly Float32Array[],
  sampleRate: number,
): Uint8Array {
  const count: number = channels.length;
  const frames: number = channels[0]?.length ?? 0;
  const block: number = count * 2;
  const extensible: boolean = count > 2;
  const header: number = extensible ? 68 : 44;
  if (
    frames === 0 ||
    count > 0xffff / 2 ||
    channels.some((channel: Float32Array): boolean => channel.length !== frames) ||
    frames > (0xffffffff - header + 8) / block ||
    sampleRate <= 0 ||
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
  view.setUint32(16, header - 28, true);
  view.setUint16(20, extensible ? 0xfffe : 1, true);
  view.setUint16(22, count, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * block, true);
  view.setUint16(32, block, true);
  view.setUint16(34, 16, true);
  if (extensible) {
    view.setUint16(36, 22, true);
    view.setUint16(38, 16, true);
    // The mask of places at 40 stays zero. The identifier of PCM follows it.
    bytes.set([1, 0, 0, 0, 0, 0, 16, 0, 128, 0, 0, 170, 0, 56, 155, 113], 44);
  }
  tag(header - 8, "data");
  view.setUint32(header - 4, frames * block, true);
  for (let k: number = 0; k < frames; ++k)
    for (let c: number = 0; c < count; ++c) {
      const sample: number = channels[c]![k]!;
      if (Math.abs(sample) > 1)
        throw new Error(`PCM amplitude ${sample} at frame ${k}, channel ${c}`);
      view.setInt16(header + block * k + 2 * c, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
    }
  return bytes;
}
