import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
import { upperFrameProduct } from "../surface-gap/upperFrameProduct";
import type { ICrossingPart } from "./ICrossingPart";
import { measureToCrossingTriangle } from "./measureToCrossingTriangle";

type Point = readonly [number, number, number];

/**
 * Tell how far of the way from one place to another stays within a distance of one triangle.
 *
 * The distance from a triangle is convex along a line, so a way whose two ends lie within it lies
 * within it whole. It is left through the face, through an edge or through a corner, each moved
 * out by the distance, so the end of the way is one of seven points that a formula gives. It is
 * aimed at a distance halfway between that of the first place and the one asked, and measured
 * once more, so that rounding cannot carry it out.
 *
 * @reference S. Boyd and L. Vandenberghe, "Convex Optimization", 2004, section 3.2.5: the
 *   distance to a convex set is convex
 * @returns The share of the way, or `null` where the first place lies farther away already.
 */
export function reachBesideTriangle(
  holder: ICrossingPart,
  triangle: number,
  from: Point,
  to: Point,
  within: number,
  weights: Float64Array,
): number | null {
  const near: number = measureToCrossingTriangle(holder, triangle, from, weights);
  if (!(near <= within)) return null;
  const far: number = measureToCrossingTriangle(holder, triangle, to, weights);
  if (far <= within) return 1;
  // The chord of a convex function lies above it.
  const fraction = lowerSum(within, -near) / upperSum(far, -near);
  let reach = fraction > 0 ? AutoMovieGeometryMath.adjacentFloat64(fraction, false) : 0;
  const aim = AutoMovieGeometryMath.midpoint(near, within);
  const way: Point = less(to, from);

  function ask(share: number): void {
    const strictlyInside: boolean = share > reach && share < 1;
    if (!strictlyInside) return;
    const place: Point = [
      from[0] + share * way[0], from[1] + share * way[1], from[2] + share * way[2],
    ];
    const distance = measureToCrossingTriangle(holder, triangle, place, weights);
    if (!(distance <= within)) return;
    // Bound the roundoff of the interpolation used to test this proposal.
    function error(i: number): number {
      return Math.max(
        upperSum(upperSum(from[i]!, -place[i]!), upperFrameProduct(share, upperSum(to[i]!, -from[i]!))),
        upperSum(upperSum(place[i]!, -from[i]!), upperFrameProduct(share, upperSum(from[i]!, -to[i]!))),
      );
    }
    if (upperSum(distance, upperHypot3(error(0), error(1), error(2))) <= within)
      reach = share;
  }
  /** Leave a ball about the origin of `beside`, or a cylinder where both have no part along it. */
  function leave(beside: Point, along: Point): void {
    const square: number = dot(along, along);
    if (square === 0) return;
    const closest: number = -dot(beside, along) / square;
    const foot: Point = [
      beside[0] + closest * along[0],
      beside[1] + closest * along[1],
      beside[2] + closest * along[2],
    ];
    const rest: number = aim * aim - dot(foot, foot);
    if (rest >= 0) ask(closest + Math.sqrt(rest / square));
  }

  const corners: readonly Point[] = [0, 1, 2].map((i: number): Point => {
    const at: number = 3 * holder.indices[3 * triangle + i]!;
    return [holder.positions[at]!, holder.positions[at + 1]!, holder.positions[at + 2]!];
  });
  const [a, b, c]: readonly Point[] = corners;
  const normal: Point = cross(less(b!, a!), less(c!, a!));
  const size: number = Math.sqrt(dot(normal, normal));
  const slope: number = size === 0 ? 0 : dot(way, normal) / size;
  if (slope !== 0) {
    const height: number = dot(less(from, a!), normal) / size;
    ask((slope > 0 ? aim - height : aim + height) / Math.abs(slope));
  }
  for (let i: number = 0; i < 3; ++i) {
    const beside: Point = less(from, corners[i]!);
    leave(beside, way);
    const edge: Point = less(corners[(i + 1) % 3]!, corners[i]!);
    if (dot(edge, edge) !== 0) leave(across(beside, edge), across(way, edge));
  }
  return reach;
}

function less(one: Point, other: Point): Point {
  return [one[0] - other[0], one[1] - other[1], one[2] - other[2]];
}

function dot(one: Point, other: Point): number {
  return one[0] * other[0] + one[1] * other[1] + one[2] * other[2];
}

function cross(one: Point, other: Point): Point {
  return [
    one[1] * other[2] - one[2] * other[1],
    one[2] * other[0] - one[0] * other[2],
    one[0] * other[1] - one[1] * other[0],
  ];
}

/** The part of a way across an edge. */
function across(way: Point, edge: Point): Point {
  const share: number = dot(way, edge) / dot(edge, edge);
  return [way[0] - share * edge[0], way[1] - share * edge[1], way[2] - share * edge[2]];
}
