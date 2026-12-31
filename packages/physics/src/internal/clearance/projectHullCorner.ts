import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

const ZERO = new Float64Array(3);

/**
 * The margin of a ball in a hull is the least signed distance to an
 * outward plane less its radius. The three placed vertices of each
 * plane preserve offsets that a rounded plane constant would erase.
 */
export function projectHullCorner(
  wall: AutoMovieGeometrySeparationOperations.ISeparationCore,
  vertex: Float64Array,
  centre: Float64Array | undefined,
  radius: number,
  places: Float64Array,
  atA: number,
  atB: number,
  turns?: Float64Array,
): AutoMovieGeometrySeparationOperations.ISphereSeparationGrid | undefined {
  const offsets = wall.source ?? wall.corners ?? wall.offsets!;
  const { grid, scale } = AutoMovieGeometrySeparationOperations.sphereSeparationGrid(
    places, atB, places, atA, ZERO, 0, vertex, 0,
    0, radius, false, wall.origin ?? wall.centre, centre, offsets,
    undefined, undefined, wall.turns, turns,
  );
  const start = grid.length - offsets.length;
  let best: AutoMovieGeometrySeparationOperations.ISphereSeparationGrid | undefined;
  for (let face = 0; face + 1 < wall.starts.length; ++face) {
    const first = wall.starts[face]!, last = wall.starts[face + 1]!;
    const a = start + 3 * wall.loops[first]!;
    for (let j = first + 2; j < last; ++j) {
      const b = start + 3 * wall.loops[j - 1]!;
      const c = start + 3 * wall.loops[j]!;
      const n = [cross(1, 2), cross(2, 0), cross(0, 1)];
      const norm = n[0]! * n[0]! + n[1]! * n[1]! + n[2]! * n[2]!;
      if (norm === 0n) continue;
      let dot = 0n;
      for (let k = 0; k < 3; ++k) dot += n[k]! * (grid[a + k]! - grid[6 + k]!);
      const r = grid[2]! * norm;
      const candidate: AutoMovieGeometrySeparationOperations.ISphereSeparationGrid = {
        grid: [1n, r, 0n], scale, radius: r, squared: dot * dot * norm, denominator: norm,
        interior: dot < 0n, ...(dot === 0n && { direction: n }),
      };
      if (!best || AutoMovieGeometrySeparationOperations.compareSeparationGaps(candidate, best) < 0) {
        best = candidate;
        for (let k = 0; k < 3; ++k) {
          const p = grid[6 + k]! * norm;
          best.grid[3 + k] = p;
          best.grid[6 + k] = p + dot * n[k]!;
        }
      }
      break;

      function cross(i: number, k: number): bigint {
        return (grid[b + i]! - grid[a + i]!) * (grid[c + k]! - grid[a + k]!) -
          (grid[b + k]! - grid[a + k]!) * (grid[c + i]! - grid[a + i]!);
      }
    }
  }
  return best;
}
