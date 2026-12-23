import { decodeSrgb } from "./decodeSrgb";

/**
 * Flip WebGL bottom-up RGBA bytes to top-down output rows and average each
 * `factor`-by-`factor` block into straight-alpha RGBA bytes.
 *
 * Colour is averaged as light: every sample is divided by its alpha, decoded
 * from sRGB, weighted by its alpha, and the mean is encoded again. A pixel half
 * white and half black is byte 188, which is half the light.
 *
 * When `target` is supplied with the exact output byte length, writes into it
 * directly so consecutive draw calls avoid multi-megabyte allocations.
 */
export function packDrawPixels(
  bytes: Uint8Array,
  width: number,
  height: number,
  factor: number,
  target?: Uint8Array,
): Uint8Array {
  if (bytes.length !== width * height * 4)
    throw new Error(
      `Drawn target holds ${bytes.length} bytes where ${width}x${height} RGBA needs ${width * height * 4}`,
    );
  if (factor < 1 || width % factor !== 0 || height % factor !== 0)
    throw new Error(
      `Supersampling factor ${factor} does not divide the drawn target ${width}x${height}`,
    );

  // Flip to rows from the top while averaging each factor-by-factor block.
  const outWidth: number = width / factor;
  const outHeight: number = height / factor;
  const outLength: number = outWidth * outHeight * 4;
  const out: Uint8Array =
    target !== undefined && target.length === outLength
      ? target
      : new Uint8Array(outLength);
  if (factor === 1) {
    const stride: number = width * 4;
    for (let row: number = 0; row < height; row++) {
      const start: number = (height - 1 - row) * stride;
      out.set(bytes.subarray(start, start + stride), row * stride);
    }
    // One opaque pixel already has straight colour. Only the others need
    // their colour replaced, including any nonzero bytes under zero alpha.
    for (let at: number = 0; at < out.length; at += 4) {
      const alpha: number = out[at + 3]!;
      if (alpha === 255) continue;
      for (let channel: number = at; channel < at + 3; ++channel)
        out[channel] =
          alpha === 0
            ? 0
            : Math.min(255, Math.round((out[channel]! * 255) / alpha));
    }
    return out;
  }

  const area: number = factor * factor;
  const light: Float64Array = Float64Array.from(
    { length: 256 },
    (_: unknown, byte: number): number => decodeSrgb(byte / 255),
  );
  const sum: [number, number, number] = [0, 0, 0];
  for (let row: number = 0; row < outHeight; row++)
    for (let column: number = 0; column < outWidth; column++) {
      let alpha: number = 0;
      sum.fill(0);
      for (let dy: number = 0; dy < factor; dy++) {
        const source: number = height - 1 - (row * factor + dy);
        const start: number = source * width + column * factor;
        for (let dx: number = 0; dx < factor; dx++) {
          const at: number = (start + dx) * 4;
          const cover: number = bytes[at + 3]!;
          if (cover === 0) continue;
          alpha += cover;
          for (let channel: number = 0; channel < 3; ++channel) {
            const byte: number = bytes[at + channel]!;
            sum[channel]! +=
              cover *
              (cover === 255
                ? light[byte]!
                : decodeSrgb(Math.min(1, byte / cover)));
          }
        }
      }
      const at: number = (row * outWidth + column) * 4;
      for (let channel: number = 0; channel < 3; ++channel)
        out[at + channel] =
          alpha === 0 ? 0 : Math.round(255 * encodeSrgb(sum[channel]! / alpha));
      out[at + 3] = Math.round(alpha / area);
    }
  return out;
}

/** The sRGB value of a share of light, IEC 61966-2-1. */
function encodeSrgb(light: number): number {
  return light <= 0.0031308
    ? 12.92 * light
    : 1.055 * light ** (1 / 2.4) - 0.055;
}
