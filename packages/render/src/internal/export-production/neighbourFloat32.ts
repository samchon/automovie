/**
 * The binary32 number beside a positive number: the least that is not below it,
 * or the greatest that is below it.
 */
export function neighbourFloat32(value: number, side: "up" | "below"): number {
  const floats: Float32Array = new Float32Array([value]);
  const words: Uint32Array = new Uint32Array(floats.buffer);
  const rounded: number = floats[0]!;
  const word: number = words[0]!;
  if (side === "up" && rounded < value) words[0] = word + 1;
  if (side === "below" && rounded >= value) words[0] = word - 1;
  return floats[0]!;
}
