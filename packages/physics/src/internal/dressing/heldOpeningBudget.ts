import {
  AutoMovieGeometryOutwardIntervalOperations,
  AutoMovieGeometryPlanarHull,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentRim,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

/**
 * Necessary length budget for a complete rim held in the support plane.
 * Any loop enclosing the section is at least as long as its convex envelope.
 * Each exposed material edge can extend by at most the declared stretch.
 * The converse does not establish contact, retention or a seam placement.
 */
export function heldOpeningBudget(
  topology: IAutoMovieGarmentTopology,
  opening: string,
  section: readonly IAutoMovieVector2[],
  stretch: number,
): { minimum: number; maximum: number } | null {
  const matches: IAutoMovieGarmentRim[] = topology.rims.filter(
    (rim: IAutoMovieGarmentRim): boolean => rim.names.includes(opening),
  );
  const rim: IAutoMovieGarmentRim | undefined = matches[0];
  if (matches.length !== 1 || !rim || rim.particles.length < 3 ||
      rim.names.length !== rim.particles.length || rim.names.some((
        name: string,
      ): boolean => name !== opening))
    return null;
  const links: Map<number, number> = new Map();
  for (const [i, id] of rim.particles.entries())
    links.set(id, rim.particles[(i + 1) % rim.particles.length]!);
  if (links.size !== rim.particles.length) return null;
  const seen: Set<number> = new Set();
  let length: Interval = [0, 0];
  for (let i: number = 0; i < topology.indices.length; i += 3)
    for (let j: number = 0; j < 3; ++j) {
      const a: number = topology.indices[i + j]!;
      const b: number = topology.indices[i + (j + 1) % 3]!;
      const x: number = topology.particles[a]!;
      const y: number = topology.particles[b]!;
      const key: number | undefined = links.get(x) === y
        ? x
        : links.get(y) === x
          ? y
          : undefined;
      if (key === undefined) continue;
      if (seen.has(key)) return null;
      seen.add(key);
      length = add(length, distance(topology.flat[a]!, topology.flat[b]!));
    }
  if (seen.size !== links.size) return null;
  const hull: IAutoMovieVector2[] = AutoMovieGeometryPlanarHull.prepareVertices("x", "y")(
    section,
  );
  if (hull.length < 3) return null;
  let tape: Interval = [0, 0];
  for (const [i, p] of hull.entries())
    tape =
    add(tape, distance(p, hull[(i + 1) % hull.length]!));
  const maximum: number = multiply(length, add([1, 1], [stretch, stretch]))[1];
  // Detects arithmetic overflow in outward-interval rim budget.
  if (maximum === Infinity || tape[0] <= 0) return null;
  return { minimum: tape[0], maximum };
}

type Interval = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;
const { addOutwardIntervals: add, multiplyOutwardIntervals: multiply } = AutoMovieGeometryOutwardIntervalOperations;

function distance(a: IAutoMovieVector2, b: IAutoMovieVector2): Interval {
  const x: Interval = add([a.x, a.x], [-b.x, -b.x]);
  const y: Interval = add([a.y, a.y], [-b.y, -b.y]);
  const square: Interval = add(multiply(x, x), multiply(y, y));
  return add([0, 0], [Math.sqrt(Math.max(0, square[0])), Math.sqrt(square[1])]);
}
