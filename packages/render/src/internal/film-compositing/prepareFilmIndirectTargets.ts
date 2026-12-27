import { AutoMovieGeometryFilmPassOperations } from "@automovie/geometry";
import * as THREE from "three";

import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmIndirectTargets } from "./IFilmIndirectTargets";
import { createFilmPassTarget } from "./createFilmPassTarget";
import { releaseFilmIndirectTargets } from "./releaseFilmIndirectTargets";

/**
 * Size the indirect stage's occlusion targets to the raster: the current ones
 * at the same raster, or the planned ones, nearest-filtered, after the old ones
 * are released.
 *
 * @param block Raster pixels per side of the block that one texel of the raw visibility stands for.
 */
export function prepareFilmIndirectTargets(
  stage: Pick<IFilmIndirectStage, "targets">,
  width: number,
  height: number,
  block: number = 1,
): IFilmIndirectTargets {
  if (
    stage.targets !== null &&
    stage.targets.width === width &&
    stage.targets.height === height &&
    stage.targets.block === block
  )
    return stage.targets;
  releaseFilmIndirectTargets(stage);
  const [normal, raw, visibility] = AutoMovieGeometryFilmPassOperations.planFilmOcclusionTargets(
    width,
    height,
  );
  stage.targets = {
    width,
    height,
    block,
    normal: createFilmPassTarget(normal, THREE.NearestFilter),
    raw: createFilmPassTarget(
      {
        ...raw,
        width: Math.ceil(raw.width / block),
        height: Math.ceil(raw.height / block),
      },
      THREE.NearestFilter,
    ),
    visibility: createFilmPassTarget(visibility, THREE.NearestFilter),
  };
  return stage.targets;
}
