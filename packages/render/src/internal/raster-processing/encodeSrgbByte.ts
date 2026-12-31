import { encodeSrgbByteWith } from "./encodeSrgbByteWith";

/**
 * The sRGB byte of a share of light in [0, 1], the byte that rounding
 * `255 * encodeSrgb(light)` gives, for a picture whose every channel asks for one.
 *
 * The curve lies near the square root, so the root of the light finds the byte at the
 * start of its share, and no share holds more than one step to the next byte.
 */
export function encodeSrgbByte(light: number): number {
  return encodeSrgbByteWith(light, Math.sqrt);
}
