import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

/** Metres from the middle of a solid to its nearest side, 0 for a surface. */
export function readInner(core: AutoMovieGeometrySeparationOperations.ISeparationCore | null): number {
  if (!core) return 0;
  const { faces, starts, centre, radius } = core;
  let least: number = Infinity;
  for (let face: number = 0; face + 1 < starts.length; ++face)
    least = Math.min(
      least,
      faces[4 * face + 3] - faces[4 * face] * centre[0] - faces[4 * face + 1] * centre[1] - faces[4 * face + 2] * centre[2],
    );
  return least === Infinity ? radius : least + radius;
}
