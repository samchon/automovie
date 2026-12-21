import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

const FILM_REFINEMENT = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT;
const addScaled = AutoMovieGeometryVector3.addScaled;
const dot = AutoMovieGeometryVector3.dot;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * FCL ae86ecde, KDOP::overlap (BSD-3-Clause), on proposed axes.
 * The initial centres merely choose a direction. A strict support gap at
 * both ends holds for every linear trajectory and its convex combinations.
 * The axis one-norm bounds its length without a division or square root.
 */
export function separateIndexedClothStencil(
  a: Vector,
  b: Vector,
  c: Vector,
  d: Vector,
  endA: Vector,
  endB: Vector,
  endC: Vector,
  endD: Vector,
  split: 1 | 2,
  gap: number,
): boolean {
  const axis: Vector = {
    x: a.x - c.x + (split === 1 ? a.x - b.x + (a.x - d.x) : b.x - d.x),
    y: a.y - c.y + (split === 1 ? a.y - b.y + (a.y - d.y) : b.y - d.y),
    z: a.z - c.z + (split === 1 ? a.z - b.z + (a.z - d.z) : b.z - d.z),
  };
  if (gap < 0) return false;

  // Retain the garment contact allowance for subtraction, interpolation
  // and distance, also covering each three-term support dot product.
  const scale: number = Math.max(
    1,
    extent(a),
    extent(b),
    extent(c),
    extent(d),
    extent(endA),
    extent(endB),
    extent(endC),
    extent(endD),
  );
  const guard: number = 128 * Number.EPSILON * scale;
  if (guard >= FILM_REFINEMENT) return false;
  if (!separates(axis)) {
    if (split !== 2) return false;
    // For parallel edges staggered along their length, project the
    // centre difference off the first edge. As in Jolt ClosestPoint.h,
    // GetBaryCentricCoordinates for a line (MIT), its residual gives
    // the perpendicular. It only proposes another support direction.
    const span: Vector = subtract(b, a);
    const square: number = dot(span, span);
    if (square <= FILM_REFINEMENT * FILM_REFINEMENT) return false;
    const normal: Vector = addScaled(axis, span, -dot(axis, span) / square);
    if (!separates(normal)) return false;
  }

  // Preserve the segment solver's refusal when a nonzero span can vanish
  // under scaling. Require a component that stays resolved for the sweep.
  return split === 1 ||
    (resolved(a, b, endA, endB) && resolved(c, d, endC, endD));

  function separates(n: Vector): boolean {
    const norm: number = Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z);
    if (norm <= FILM_REFINEMENT) return false;
    const margin: number = (gap + FILM_REFINEMENT + guard) * norm;
    return support(n, a, b, c, d) > margin &&
      support(n, endA, endB, endC, endD) > margin;
  }

  function support(
    n: Vector,
    p: Vector,
    q: Vector,
    r: Vector,
    s: Vector,
  ): number {
    const low: number = dot(n, p);
    const other: number = dot(n, q);
    const high: number = Math.max(dot(n, r), dot(n, s));
    return split === 1
      ? low - Math.max(other, high)
      : Math.min(low, other) - high;
  }
}

function extent(p: Vector): number {
  return Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
}

function resolved(a: Vector, b: Vector, endA: Vector, endB: Vector): boolean {
  return remains(a.x - b.x, endA.x - endB.x) ||
    remains(a.y - b.y, endA.y - endB.y) ||
    remains(a.z - b.z, endA.z - endB.z);
}

function remains(start: number, end: number): boolean {
  return (start > FILM_REFINEMENT && end > FILM_REFINEMENT) ||
    (start < -FILM_REFINEMENT && end < -FILM_REFINEMENT);
}
