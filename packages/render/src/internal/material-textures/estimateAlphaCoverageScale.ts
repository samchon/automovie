import type { ICoverageMipmap } from "./ICoverageMipmap";
import { measureAlphaCoverage } from "./measureAlphaCoverage";

/**
 * Alpha scale that brings a cutout image to a wanted coverage.
 *
 * Ported from `EstimateAlphaScaleForCoverage` in DirectXTex at 95231b6e (MIT,
 * Copyright (c) Microsoft Corporation), DirectXTex/DirectXTexMipmaps.cpp: ten
 * bisections between zero and four, starting from one.
 *
 * @reference [DirectXTex](https://github.com/microsoft/DirectXTex): the search of the
 * alpha scale
 */
export function estimateAlphaCoverageScale(
  image: ICoverageMipmap,
  cutoff: number,
  target: number,
): number {
  let least: number = 0;
  let most: number = 4;
  let scale: number = 1;
  for (let step: number = 0; step < 10; ++step) {
    const coverage: number = measureAlphaCoverage(image, cutoff, scale);
    if (coverage < target) least = scale;
    else if (coverage > target) most = scale;
    else break;
    scale = (least + most) / 2;
  }
  return scale;
}
