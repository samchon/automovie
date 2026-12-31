import { AutoMovieGeometrySurfaceGapOperations, AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperSum } from "../clearance/upperSum";
import { spanTouch } from "../impact/spanTouch";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightSurface } from "./IFlightSurface";
import { STATE } from "./STATE";
import { placeOnSurface } from "./placeOnSurface";
import { readGap } from "./readGap";

/**
 * Bound how far the normal of a solid under a ball differs between its centre and any other place that is near.
 *
 * The way from the nearest point of a convex solid to a place changes by no more than the place moves. So two places that are both
 * `r` away from it at least have normals that differ by at most their distance over `r`, on a face, a round side, an edge and a corner
 * alike. Where the solid has the same normal at the four corners of a square around the centre, one flat face lies under all places
 * within reach, and only rounding is left. The nearest normal of triangles may jump, and is bounded for every place within reach.
 *
 * @param second At which the ball is there.
 * @param centre Its centre, metres in the world, which is its root.
 * @param normal Unit normal of the solid there.
 * @param reach Metres to the other place at most, against the solid.
 * @param gap Metres between the ball and the solid at most, on either side.
 * @returns Length of the difference of both unit normals, or Infinity where nothing bounds it.
 */
export function boundTilt(
  given: IFlightCase,
  solid: number,
  second: number,
  centre: ArrayLike<number>,
  normal: readonly [number, number, number],
  reach: number,
  gap: number,
): number {
  const surface: IFlightSurface | "open" | null = given.surfaces(solid);
  if (surface === "open" || given.ball === null || reach === Infinity) return Infinity;
  if (surface === null) {
    const away: number = lowerSum(given.ball, -upperSum(gap, reach));
    if (away <= 0) return Infinity;
    const most: number = upperDiv(reach, away);
    return most > FLAT && isFlat() ? FLAT : most;
  }
  const { point, blur }: ReturnType<typeof placeOnSurface> =
    placeOnSurface(surface, given.solids[solid]!, second, { x: centre[0]!, y: centre[1]!, z: centre[2]! });
  const { ground }: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTurn =
    AutoMovieGeometrySurfaceGapOperations.boundSurfaceGapTurn(surface.body, point, point, surface.work, upperSum(reach, blur));
  // Each of both may differ from the nearest normal by that angle, which is longer than its chord.
  return ground === null ? Infinity : 2 * ground;

  /** Whether the normal is the same at the four corners. */
  function isFlat(): boolean {
    const [, one, other]: ReturnType<typeof spanTouch> = spanTouch({ x: normal[0], y: normal[1], z: normal[2] });
    const own: Float64Array = new Float64Array(STATE);
    own[6] = 1;
    const wide: number = upperSum(reach, gap);
    for (const [a, b] of CORNERS) {
      own[0] = centre[0]! + wide * (a * one.x + b * other.x);
      own[1] = centre[1]! + wide * (a * one.y + b * other.y);
      own[2] = centre[2]! + wide * (a * one.z + b * other.z);
      const { gap: there, normal: turned }: ReturnType<typeof readGap> = readGap(given, own, solid, second);
      const change: readonly number[] = turned.map((part, axis) => part - normal[axis]!);
      if (there === Infinity || AutoMovieGeometryVectorsOperations.dot(change, change) > Number.EPSILON) return false;
    }
    return true;
  }
}

/** Between two normals that are the same but for the root of the rounding. */
const FLAT: number = 2 * Math.sqrt(Number.EPSILON);

/** Corners of a square whose half side is 1. */
const CORNERS: readonly (readonly [number, number])[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
