import { encodeDrawBase64 } from "./encodeDrawBase64";
import { packDrawPixels } from "./packDrawPixels";

/**
 * Turn the bytes WebGL read from a drawn target into the base64 text a draw
 * page returns: rows flipped to start at the top, and a supersampled target
 * reduced to the picture's size by averaging each `factor` by `factor` block.
 *
 * `bytes` holds `width * height * 4` RGBA bytes of the drawn target, rows from
 * the bottom as `readPixels` writes them. The result holds `(width / factor) *
 * (height / factor) * 4` bytes, rows from the top. Averaging is the area
 * filter: each output pixel is the mean light of the target pixels it covers.
 *
 * The target's colour is associated with its alpha, as blending over a cleared
 * target leaves it, so each sample's straight colour is decoded from sRGB and
 * weighted by its alpha, and the mean is encoded into straight colour, 0 where
 * the alpha is 0, each rounded to the nearest byte. An unweighted mean would
 * let a transparent sample's black darken every half-covered edge.
 *
 * It throws when the byte count is not the size's, or the factor is not a whole
 * number dividing both sides.
 */
export function encodeDrawPixels(
  bytes: Uint8Array,
  width: number,
  height: number,
  factor: number,
): string {
  return encodeDrawBase64(packDrawPixels(bytes, width, height, factor));
}
