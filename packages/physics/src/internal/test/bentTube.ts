import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Sides of a tube. */
export const SIDES: number = 12;

/** Outward triangles over XYZ metres. */
interface ISurface {
  positions: Float64Array;
  indices: number[];
}

/**
 * A tube along `+X` with rings 2.5 mm apart, which may bend by 85 and 45 degrees about `Z`.
 *
 * Each bend is an arc round a middle 25 and 50 mm along the tube, wide enough that its inner side does not fold.
 */
export function tube(radius: number, first: number, last: number, bent: boolean): ISurface & { flat: { x: number; y: number }[] } {
  const step: number = 0.0025;
  const turnAt = (along: number): number => bent
    ? ([[0.025, 85, 0.016], [0.05, 45, 0.01]] as const).reduce((sum, [middle, degrees, wide]) =>
      sum + degrees * Math.PI / 180 * Math.min(1, Math.max(0, (along - middle) / wide + 1 / 2)), 0)
    : 0;
  const [positions, indices, flat]: [number[], number[], { x: number; y: number }[]] = [[], [], []];
  let [x, y]: [number, number] = [0, 0];
  for (let ring: number = 0; ring <= last; ++ring) {
    const turn: number = turnAt(ring * step);
    if (ring >= first)
      for (let side: number = 0; side < SIDES; ++side) {
        const angle: number = 2 * Math.PI * side / SIDES;
        const out: number = radius * AutoMovieGeometryMath.cos(angle);
        positions.push(x - out * AutoMovieGeometryMath.sin(turn), y + out * AutoMovieGeometryMath.cos(turn),
          radius * AutoMovieGeometryMath.sin(angle));
        if (ring === last) continue;
        const row = (along: number, round: number): number => (ring - first + along) * SIDES + (side + round) % SIDES;
        for (const [along, round] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]] as const) {
          indices.push(row(along, round));
          flat.push({ x: (ring + along) * step, y: (side + round) * 2 * radius * AutoMovieGeometryMath.sin(Math.PI / SIDES) });
        }
      }
    const next: number = turnAt((ring + 0.5) * step);
    x += step * AutoMovieGeometryMath.cos(next);
    y += step * AutoMovieGeometryMath.sin(next);
  }
  return { positions: Float64Array.from(positions), indices, flat };
}

/** Close a finger with a fan at each end, leaving the sleeve itself open. */
export function finger(bent: boolean): ISurface {
  const { positions, indices } = tube(0.0085, 0, 30, bent);
  const count = positions.length / 3;
  const closed = new Float64Array(positions.length + 6);
  closed.set(positions);
  for (let side: number = 0; side < SIDES; ++side) {
    const next = (side + 1) % SIDES;
    const last = count - SIDES;
    indices.push(count, next, side, count + 1, last + side, last + next);
    for (let axis: number = 0; axis < 3; ++axis)
      closed[3 * (count + 1) + axis]! += positions[3 * (last + side) + axis]! / SIDES;
  }
  return { positions: closed, indices };
}
