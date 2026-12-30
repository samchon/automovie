import { AutoMovieGeometryFilmShading } from "@automovie/geometry";
import type { IAutoMovieFilmShading } from "@automovie/interface";

/** Fit the probe grid to the renderer's texture, one row per probe. */
export function fitProbeGrid(
  probes: IAutoMovieFilmShading.IProbes,
  rows: number = Infinity,
): AutoMovieGeometryFilmShading.IIrradianceGrid {
  return AutoMovieGeometryFilmShading.autoMovieIrradianceGrid(probes, rows);
}
