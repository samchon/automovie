import { AutoMovieGeometryFilmShading } from "@automovie/geometry";
import type { IAutoMovieFilmShading } from "@automovie/interface";

/**
 * The grid of the asked probes, with a wider spacing while there are more of them
 * than the renderer stores, one texture row each.
 */
export function fitProbeGrid(
  probes: IAutoMovieFilmShading.IProbes,
  rows: number = Infinity,
): AutoMovieGeometryFilmShading.IIrradianceGrid {
  let grid: AutoMovieGeometryFilmShading.IIrradianceGrid = AutoMovieGeometryFilmShading.autoMovieIrradianceGrid(
    probes,
  );
  let { spacing } = probes;
  while (grid.positions.length > rows) {
    // A thin box loses probes along fewer than three axes, so more steps may follow.
    spacing *= Math.max(1.05, Math.cbrt(grid.positions.length / rows));
    grid =
      AutoMovieGeometryFilmShading.autoMovieIrradianceGrid({ ...probes, spacing });
  }
  return grid;
}
