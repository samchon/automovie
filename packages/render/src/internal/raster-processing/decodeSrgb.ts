/**
 * The share of light an sRGB value stands for, both in [0, 1].
 *
 * @reference IEC 61966-2-1:1999, the transfer function of sRGB.
 */
export function decodeSrgb(value: number): number {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}
