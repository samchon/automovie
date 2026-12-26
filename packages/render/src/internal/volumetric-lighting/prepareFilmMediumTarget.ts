import { AutoMovieGeometryFilmPassOperations } from "@automovie/geometry";
import * as THREE from "three";

import { createFilmPassTarget } from "../film-compositing/createFilmPassTarget";
import type { IFilmMediumPass } from "./IFilmMediumPass";

/**
 * The march target at a raster: the kept one when its size matches, otherwise
 * the planned one, nearest-filtered, the old one disposed. It holds the marched
 * picture and the haze alone.
 */
export function prepareFilmMediumTarget(
  pass: Pick<IFilmMediumPass, "target">,
  width: number,
  height: number,
): THREE.WebGLRenderTarget {
  if (
    pass.target !== null &&
    pass.target.width === width &&
    pass.target.height === height
  )
    return pass.target;
  const retired: THREE.WebGLRenderTarget | null = pass.target;
  pass.target = null;
  retired?.dispose();
  pass.target = createFilmPassTarget(
    AutoMovieGeometryFilmPassOperations.planFilmMediumTarget(width, height),
    THREE.NearestFilter,
    0,
    2,
  );
  return pass.target;
}
