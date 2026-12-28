import type { ICoverageMipmap } from "./ICoverageMipmap";
import { chooseAlphaCoverageScale } from "./chooseAlphaCoverageScale";
import { listAlphaScales } from "./listAlphaScales";

/**
 * Alpha scale that brings a cutout image to a wanted coverage.
 *
 * Ported from `EstimateAlphaScaleForCoverage` in DirectXTex at 95231b6e (MIT,
 * Copyright (c) Microsoft Corporation), DirectXTex/DirectXTexMipmaps.cpp: ten
 * bisections between zero and four, starting from one. The image is read once for the
 * scale at which each of its samples begins to pass, and a single-pass dyadic
 * histogram answers all ten bisections in O(1) each.
 *
 * @reference [DirectXTex](https://github.com/microsoft/DirectXTex): the search of the
 * alpha scale
 */
export function estimateAlphaCoverageScale(
  image: ICoverageMipmap,
  cutoff: number,
  target: number,
): number {
  return chooseAlphaCoverageScale(listAlphaScales(image, cutoff), target);
}
