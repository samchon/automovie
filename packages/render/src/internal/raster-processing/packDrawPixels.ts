/**
 * Flip WebGL bottom-up RGBA bytes to top-down output rows and average each
 * `factor`-by-`factor` block into straight-alpha RGBA bytes.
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
      if (alpha === 0) {
        out[at] = 0;
        out[at + 1] = 0;
        out[at + 2] = 0;
      } else {
        out[at] = Math.min(255, Math.round((out[at]! * 255) / alpha));
        out[at + 1] = Math.min(255, Math.round((out[at + 1]! * 255) / alpha));
        out[at + 2] = Math.min(255, Math.round((out[at + 2]! * 255) / alpha));
      }
    }
  } else if (factor === 2) {
    // Specialized 2x2 area filter for beauty supersampling: when all four
    // samples are opaque (alpha = 1020), (sum * 255) / 1020 = sum / 4, whose
    // round-half-up integer value is identically (sum + 2) >> 2.
    const rowStride: number = width * 4;
    const outStride: number = outWidth * 4;
    for (let row: number = 0; row < outHeight; row++) {
      let topRow: number = (height - 1 - row * 2) * rowStride;
      let bottomRow: number = topRow - rowStride;
      let destination: number = row * outStride;
      const end: number = destination + outStride;
      while (destination < end) {
        const alpha: number =
          bytes[topRow + 3]! +
          bytes[topRow + 7]! +
          bytes[bottomRow + 3]! +
          bytes[bottomRow + 7]!;
        if (alpha === 1020) {
          out[destination] =
            (bytes[topRow]! +
              bytes[topRow + 4]! +
              bytes[bottomRow]! +
              bytes[bottomRow + 4]! +
              2) >>
            2;
          out[destination + 1] =
            (bytes[topRow + 1]! +
              bytes[topRow + 5]! +
              bytes[bottomRow + 1]! +
              bytes[bottomRow + 5]! +
              2) >>
            2;
          out[destination + 2] =
            (bytes[topRow + 2]! +
              bytes[topRow + 6]! +
              bytes[bottomRow + 2]! +
              bytes[bottomRow + 6]! +
              2) >>
            2;
          out[destination + 3] = 255;
        } else if (alpha !== 0) {
          const red: number =
            bytes[topRow]! +
            bytes[topRow + 4]! +
            bytes[bottomRow]! +
            bytes[bottomRow + 4]!;
          const green: number =
            bytes[topRow + 1]! +
            bytes[topRow + 5]! +
            bytes[bottomRow + 1]! +
            bytes[bottomRow + 5]!;
          const blue: number =
            bytes[topRow + 2]! +
            bytes[topRow + 6]! +
            bytes[bottomRow + 2]! +
            bytes[bottomRow + 6]!;
          out[destination] = Math.min(255, Math.round((red * 255) / alpha));
          out[destination + 1] = Math.min(
            255,
            Math.round((green * 255) / alpha),
          );
          out[destination + 2] = Math.min(
            255,
            Math.round((blue * 255) / alpha),
          );
          out[destination + 3] = (alpha + 2) >> 2;
        } else {
          out[destination] = 0;
          out[destination + 1] = 0;
          out[destination + 2] = 0;
          out[destination + 3] = 0;
        }
        topRow += 8;
        bottomRow += 8;
        destination += 4;
      }
    }
  } else {
    const area: number = factor * factor;
    for (let row: number = 0; row < outHeight; row++)
      for (let column: number = 0; column < outWidth; column++) {
        let red: number = 0;
        let green: number = 0;
        let blue: number = 0;
        let alpha: number = 0;
        for (let dy: number = 0; dy < factor; dy++) {
          const source: number = height - 1 - (row * factor + dy);
          const start: number = source * width + column * factor;
          for (let dx: number = 0; dx < factor; dx++) {
            const at: number = (start + dx) * 4;
            red += bytes[at]!;
            green += bytes[at + 1]!;
            blue += bytes[at + 2]!;
            alpha += bytes[at + 3]!;
          }
        }

        // Associated colour over its alpha is straight colour. The block
        // area cancels from the ratio of the means.
        const at: number = (row * outWidth + column) * 4;
        if (alpha !== 0) {
          out[at] = Math.min(255, Math.round((red * 255) / alpha));
          out[at + 1] = Math.min(255, Math.round((green * 255) / alpha));
          out[at + 2] = Math.min(255, Math.round((blue * 255) / alpha));
        } else {
          out[at] = 0;
          out[at + 1] = 0;
          out[at + 2] = 0;
        }
        out[at + 3] = Math.round(alpha / area);
      }
  }

  return out;
}
