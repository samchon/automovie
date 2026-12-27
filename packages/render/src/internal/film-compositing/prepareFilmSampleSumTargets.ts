import { AutoMovieGeometryFilmPassOperations } from "@automovie/geometry";
import * as THREE from "three";

import type { IFilmSampleSum } from "./IFilmSampleSum";
import { createFilmPassTarget } from "./createFilmPassTarget";
import { releaseFilmSampleSumTargets } from "./releaseFilmSampleSumTargets";

/**
 * The two planned sum targets at a raster, nearest-filtered: the kept pair when
 * its size matches, otherwise a new pair after the old one is released.
 */
export function prepareFilmSampleSumTargets(
  sum: Pick<IFilmSampleSum, "sums">,
  width: number,
  height: number,
): [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget] {
  if (
    sum.sums !== null &&
    sum.sums[0].width === width &&
    sum.sums[0].height === height
  )
    return sum.sums;
  releaseFilmSampleSumTargets(sum);
  const [first, second] = AutoMovieGeometryFilmPassOperations.planFilmSampleTargets(
    width,
    height,
  );
  sum.sums = [
    createFilmPassTarget(first, THREE.NearestFilter),
    createFilmPassTarget(second, THREE.NearestFilter),
  ];
  return sum.sums;
}
