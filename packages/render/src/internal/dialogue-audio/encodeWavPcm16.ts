/**
 * Encode stereo PCM16 WAVE with a 44-byte header.
 *
 * Round nonnegative samples on a 32767 scale and negative ones on a 32768
 * scale. Refuse out-of-range amplitudes.
 *
 * @param left Left channel.
 * @param right Right channel.
 * @param sampleRate Samples per second.
 * @returns Canonical 44-byte-header RIFF/WAVE bytes.
 * @throws {Error} When channel lengths are empty, unequal or exceed the RIFF
 *   limit, the rate is nonpositive, or a sample magnitude exceeds one.
 */
export function encodeWavPcm16(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
): Uint8Array {
  if (
    left.length === 0 ||
    left.length !== right.length ||
    left.length > (0xffffffff - 36) / 4 ||
    sampleRate <= 0 ||
    sampleRate > 0xffffffff / 4
  )
    throw new Error("Invalid stereo PCM length or rate");
  const bytes: Uint8Array = new Uint8Array(44 + left.length * 4);
  const view: DataView = new DataView(bytes.buffer);
  function tag(at: number, text: string): void {
    for (let k: number = 0; k < text.length; k++)
      bytes[at + k] = text.charCodeAt(k);
  }
  tag(0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, left.length * 4, true);
  const frames: number = left.length;
  for (let k: number = 0; k < frames; ++k) {
    const l: number = left[k]!;
    if (Math.abs(l) > 1)
      throw new Error(`PCM amplitude ${l} at frame ${k}, channel 0`);
    const r: number = right[k]!;
    if (Math.abs(r) > 1)
      throw new Error(`PCM amplitude ${r} at frame ${k}, channel 1`);
    const offset: number = 44 + 4 * k;
    view.setInt16(offset, Math.round(l * (l < 0 ? 32768 : 32767)), true);
    view.setInt16(offset + 2, Math.round(r * (r < 0 ? 32768 : 32767)), true);
  }
  return bytes;
}
