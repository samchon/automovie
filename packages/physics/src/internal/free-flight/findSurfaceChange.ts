import {
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometryVectorsOperations,
} from "@automovie/geometry";

import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightSurface } from "./IFlightSurface";
import { placeOnSurface } from "./placeOnSurface";

/**
 * Tell when a ball that goes on along the face on which it lies gets to another face, edge or corner.
 *
 * It is followed over the plane of that face under its weight and all other forces, without friction. Up to there the nearest
 * feature of the triangles is the one of the begin. That holds for the straight way to where the ball would be at the
 * end. Friction and a bent way change the second a little, so it tells where to look and proves nothing. Whoever cuts a step
 * there checks the step that he gets.
 *
 * @param normal Of the surface at the begin.
 * @param pull Metres per second squared.
 * @returns Seconds after the begin. `null` where no other feature comes, where the solid moves or has no triangles, and where the
 *   begin is not on one feature alone.
 */
export function findSurfaceChange(
  given: Pick<IFlightCase, "surfaces" | "solids">,
  solid: number,
  state: Float64Array,
  start: number,
  end: number,
  normal: ArrayLike<number>,
  pull: readonly number[],
): number | null {
  const surface: IFlightSurface | "open" | null = given.surfaces(solid);
  const other = given.solids[solid]!;
  if (surface === null || surface === "open" || !(surface.isGround || standsWithin(other, start, end))) return null;
  const flat = (one: ArrayLike<number>): readonly number[] => {
    const over: number = AutoMovieGeometryVectorsOperations.dot(one, normal);
    return [0, 1, 2].map((axis) => one[axis]! - over * normal[axis]!);
  };
  const seconds: number = end - start;
  const [speed, gain]: [readonly number[], readonly number[]] = [flat(state.subarray(7, 10)), flat(pull)];
  const goes: readonly number[] = speed.map((one, axis) => seconds * (one + (seconds / 2) * gain[axis]!));
  const square: number = AutoMovieGeometryVectorsOperations.dot(goes, goes);
  if (square === 0) return null;
  const place = (share: number): ReturnType<typeof placeOnSurface>["point"] =>
    placeOnSurface(surface, other, start, {
      x: state[0]! + share * goes[0]!,
      y: state[1]! + share * goes[1]!,
      z: state[2]! + share * goes[2]!,
    }).point;
  const { alone: { from, to }, change }: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTurn =
    AutoMovieGeometrySurfaceGapOperations.boundSurfaceGapTurn(surface.body, place(0), place(1), surface.work);
  if (change === null || from > 0 || to === 0) return null;
  // Along the way it has gone the share `b t + c t²` after `t` seconds.
  const b: number = AutoMovieGeometryVectorsOperations.dot(speed, goes) / square;
  const c: number = AutoMovieGeometryVectorsOperations.dot(gain, goes) / (2 * square);
  const root: number = b + Math.sqrt(Math.max(0, b * b + 4 * c * to));
  return root > 0 ? (2 * to) / root : null;
}
