import { decodeSrgb } from "./decodeSrgb";

/** The share of light that each byte of an sRGB picture stands for. */
export const SRGB_BYTE_LIGHT: ArrayLike<number> = Float64Array.from(
  { length: 256 },
  (_: unknown, byte: number): number => decodeSrgb(byte / 255),
);
