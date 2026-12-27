import { SRGB_BYTE_LIGHT } from "./SRGB_BYTE_LIGHT";
import { encodePqCode } from "./encodePqCode";

/**
 * The 16-bit PQ code of each byte of an sRGB picture. The quantizer takes each
 * channel alone, so a byte has one code.
 */
export const SRGB_BYTE_PQ_CODES: ArrayLike<number> = Uint16Array.from(
  SRGB_BYTE_LIGHT,
  encodePqCode,
);
