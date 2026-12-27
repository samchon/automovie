import { COVERAGE_WEIGHTS } from "./COVERAGE_WEIGHTS";
import type { ICoverageMipmap } from "./ICoverageMipmap";

/**
 * Share of a cutout image whose scaled alpha passes the cutoff.
 *
 * Ported from `CalculateAlphaCoverage` in DirectXTex at 95231b6e (MIT,
 * Copyright (c) Microsoft Corporation), DirectXTex/DirectXTexMipmaps.cpp. The
 * source takes 8 by 8 bilinear samples between four neighbouring texels, but
 * overwrites the four alphas with the first sample, so the other 63 repeat it.
 * Taking only that sample gives the same share.
 *
 * @reference [DirectXTex](https://github.com/microsoft/DirectXTex): the measure of
 * coverage
 * @returns The share from 0 to 1; 0 for an image one texel wide or high, which
 *   has no four neighbours.
 */
export function measureAlphaCoverage(
  image: ICoverageMipmap,
  cutoff: number,
  scale: number,
): number {
  const { data, width, height }: ICoverageMipmap = image;
  if (width < 2 || height < 2) return 0;
  const [self, beside, below, across]: typeof COVERAGE_WEIGHTS = COVERAGE_WEIGHTS;
  const factor: number = scale / 255;
  let count: number = 0;
  for (let y: number = 0; y < height - 1; ++y)
    for (let x: number = 0; x < width - 1; ++x) {
      const i: number = 4 * (y * width + x) + 3;
      const j: number = i + 4 * width;
      const sample: number =
        self * Math.min(1, factor * data[i]!) +
        beside * Math.min(1, factor * data[i + 4]!) +
        below * Math.min(1, factor * data[j]!) +
        across * Math.min(1, factor * data[j + 4]!);
      if (sample > cutoff) ++count;
    }
  return count / ((width - 1) * (height - 1));
}
