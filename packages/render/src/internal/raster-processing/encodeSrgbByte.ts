import { decodeSrgb } from "./decodeSrgb";
import { encodeSrgb } from "./encodeSrgb";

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

/**
 * Same exact byte lookup as {@link encodeSrgbByte} using a caller-supplied
 * square-root boundary.
 */
export function encodeSrgbByteWith(
  light: number,
  sqrt: (x: number) => number,
): number {
  const byte: number = STARTS[Math.floor(sqrt(light) * SHARES)]!;
  return light >= STEPS[byte]! ? byte + 1 : byte;
}

/** Parts of the root of light. The curve rises by less than 1.5 against the root, so 0.4 of a byte in each. */
const SHARES: number = 1_024;

/** The least light that rounds to more than each byte. */
const STEPS: ArrayLike<number> = Float64Array.from(
  { length: 256 },
  (_: unknown, byte: number): number => (byte === 255
    ? Infinity
    : stepAbove(byte)),
);

/** The byte at the start of each share, derived monotonically from {@link STEPS}. */
const STARTS: ArrayLike<number> = ((): Uint8Array => {
  const starts: Uint8Array = new Uint8Array(SHARES + 1);
  let byte: number = 0;
  for (let share: number = 0; share <= SHARES; ++share) {
    const root: number = share / SHARES;
    const light: number = root * root;
    while (light >= STEPS[byte]!) ++byte;
    starts[share] = byte;
  }
  return starts;
})();

function round(light: number): number {
  return Math.round(255 * encodeSrgb(light));
}

/** The least light that rounds to more than a byte, to its last bit. */
function stepAbove(byte: number): number {
  const near: number = decodeSrgb((byte + 0.5) / 255);
  let below: number = near * (1 - 1e-12);
  let above: number = near * (1 + 1e-12);
  for (;;) {
    const middle: number = (below + above) / 2;
    if (middle <= below || middle >= above) return above;
    if (round(middle) > byte) above = middle;
    else below = middle;
  }
}
