import {
  AutoMovieGeometryFilmShading,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieFilmShading } from "@automovie/interface";

/**
 * The grid of the asked probes, with a wider spacing while there are more of them
 * than the renderer stores, one texture row each.
 *
 * Advances `spacing` analytically from the three axis counts (matching
 * `autoMovieIrradianceGrid` exactly) so the probe position array is allocated
 * only once at the final spacing.
 */
export function fitProbeGrid(
  probes: IAutoMovieFilmShading.IProbes,
  rows: number = Infinity,
): AutoMovieGeometryFilmShading.IIrradianceGrid {
  if (
    probes.spacing <= 0 ||
    probes.min.x > probes.max.x ||
    probes.min.y > probes.max.y ||
    probes.min.z > probes.max.z ||
    rows === Infinity
  )
    return AutoMovieGeometryFilmShading.autoMovieIrradianceGrid(probes);

  const dx: number = probes.max.x - probes.min.x;
  const dy: number = probes.max.y - probes.min.y;
  const dz: number = probes.max.z - probes.min.z;
  let { spacing } = probes;
  let total: number = probeCount(dx, dy, dz, spacing);
  while (Number.isSafeInteger(total) && total > rows) {
    // A thin box loses probes along fewer than three axes, so more steps may follow.
    spacing *= Math.max(1.05, AutoMovieGeometryMath.pow(total / rows, 1 / 3));
    total = probeCount(dx, dy, dz, spacing);
  }
  return AutoMovieGeometryFilmShading.autoMovieIrradianceGrid(
    spacing === probes.spacing ? probes : { ...probes, spacing },
  );
}

/** Exact probe lattice count matching `irradianceGrid`'s `weldDistance(steps) = 1e-12 * steps`. */
function probeCount(
  dx: number,
  dy: number,
  dz: number,
  spacing: number,
): number {
  const sx: number = dx / spacing;
  const sy: number = dy / spacing;
  const sz: number = dz / spacing;
  if (sx === Infinity || sy === Infinity || sz === Infinity) return Infinity;
  const cx: number = Math.floor(sx + 1e-12 * sx) + 1;
  const cy: number = Math.floor(sy + 1e-12 * sy) + 1;
  const cz: number = Math.floor(sz + 1e-12 * sz) + 1;
  if (
    !Number.isSafeInteger(cx) ||
    !Number.isSafeInteger(cy) ||
    !Number.isSafeInteger(cz)
  )
    return Infinity;
  return cx * cy * cz;
}
