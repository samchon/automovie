import type { IPhotoLetterbox } from "./IPhotoLetterbox";

/**
 * Resample the colours of a photo into a letterbox.
 *
 * A triangle filter as wide as one pixel of the coarser grid reads every photo
 * pixel, so a reduced photo keeps no aliases. At equal size each value stays
 * what it was.
 *
 * @param image The photo.
 * @param box Its place in the input.
 * @param channels Values per input pixel; those after red, green and blue stay 0.
 * @param value Input value for a colour byte.
 * @returns Row-major input values. Pixels beside the photo hold the value of byte 0.
 */
export function drawPhotoLetterbox(
  image: Pick<ImageData, "width" | "height" | "data">,
  box: IPhotoLetterbox,
  channels: number,
  value: (byte: number) => number,
): Float32Array {
  const columns: ISpread[] = spreads(
    box.width,
    image.width,
    box.left,
    box.scale,
  );
  const rows: ISpread[] = spreads(box.height, image.height, box.top, box.scale);
  // Rows of the photo at the width of the input.
  const narrow: Float64Array = new Float64Array(image.height * box.width * 3);
  for (let y: number = 0; y < image.height; ++y)
    for (const [x, { first, weights }] of columns.entries())
      for (const [k, weight] of weights.entries())
        for (let c: number = 0; c < 3; ++c)
          narrow[3 * (y * box.width +
            x) +
            c]! +=
            weight * image.data[4 * (y * image.width +
            first +
            k) +
            c]!;
  const output: Float32Array = new Float32Array(
    box.width * box.height * channels,
  );
  for (const [y, { first, weights }] of rows.entries())
    for (let x: number = 0; x < box.width; ++x)
      for (let c: number = 0; c < 3; ++c) {
        let sum: number = 0;
        for (const [k, weight] of weights.entries())
          sum += weight * narrow[3 * ((first + k) * box.width + x) + c]!;
        output[channels * (y * box.width + x) + c] = value(sum);
      }
  return output;
}

/** The photo pixels one input pixel reads, with weights that add up to 1. */
interface ISpread {
  first: number;
  weights: number[];
}

function spreads(
  length: number,
  source: number,
  start: number,
  scale: number,
): ISpread[] {
  const reach: number = Math.max(1, 1 / scale);
  return Array.from({ length }, (_: unknown, i: number): ISpread => {
    const center: number = (i + 0.5 - start) / scale;
    if (center < 0 || center > source) return { first: 0, weights: [] };
    const weights: number[] = [];
    let first: number = -1;
    for (
      let k: number = Math.max(0, Math.floor(center - reach - 0.5));
      k < source && k + 0.5 < center + reach;
      ++k
    ) {
      const weight: number = 1 - Math.abs(k + 0.5 - center) / reach;
      if (weight <= 0) continue;
      if (first < 0) first = k;
      weights.push(weight);
    }
    const sum: number = weights.reduce((a: number, b: number): number => a + b, 0);
    return { first, weights: weights.map((weight: number): number => weight / sum) };
  });
}
