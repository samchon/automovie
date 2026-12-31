/**
 * Locate a source cut on the output clock. Cancellation in the inverse
 * can hide an exact FLOAT key. Accept it only if the positive forward
 * clock separates both adjacent encodings.
 */
export function exportOutputTime(
  second: number,
  offset: number,
  rate: number,
  duration: number,
  end: number,
): number {
  if (second === end) return duration;
  const inverse: number = (second - offset) / rate;
  const candidate: number = Math.fround(inverse);
  if (candidate === inverse || candidate <= 0 || candidate >= duration
    || offset + rate * candidate !== second) return inverse;
  const values: Float32Array = new Float32Array([candidate]);
  const words: Uint32Array = new Uint32Array(values.buffer);
  const bits: number = words[0]!;
  words[0] = bits - 1;
  if (offset + rate * (values[0]!) === second) return inverse;
  words[0] = bits + 1;
  return offset + rate * (values[0]!) === second ? inverse : candidate;
}
