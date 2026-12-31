import { AutoMovieGeometrySurfaceGapOperations, AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import { upperHypot3 } from "../clearance/upperHypot3";
import { spanTouch } from "../impact/spanTouch";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightSurface } from "./IFlightSurface";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { placeOnSurface } from "./placeOnSurface";
import { readGap } from "./readGap";
import { upperTotal } from "./upperTotal";

/**
 * Bound how far the normal of a solid turns beside a whole run of a ball along it.
 *
 * A parabolic step lies inside its three control points. A step with an eased shift uses the four controls of a cubic.
 * All of these places lie in one rectangle along the solid, which is widened by what the true way may leave the given one.
 *
 * Where a convex solid has the same normal at the four corners, its nearest points there lie in one plane that bounds it, and so does
 * all between them. Along triangles the turn of the normal is bounded for each centre in the rectangle.
 *
 * @param run The steps, on a solid with a cubic translation.
 * @param normal Unit normal at the begin.
 * @param carried Speed of the solid at the start, metres per second.
 * @param gain Acceleration of the solid, metres per second squared.
 * @param jerk Constant rate of acceleration, metres per second cubed, or null for zero.
 * @param beside Metres by which the true way may leave the given one.
 * @returns Radians between two normals, or Infinity where it is not proved that the run stays on one face.
 */
export function boundFace(
  given: IFlightCase,
  solid: number,
  run: readonly IFlightWay[],
  normal: readonly [number, number, number],
  carried: readonly number[],
  gain: readonly number[],
  jerk: readonly number[] | null,
  beside: number,
): number {
  const surface: IFlightSurface | "open" | null = given.surfaces(solid);
  if (surface === "open" || beside === Infinity) return Infinity;
  const { near, solids } = given;
  const { start } = run[0]!;
  const own: Float64Array = new Float64Array(STATE);
  run[0]!.read(start, own, "right");
  const origin: readonly number[] = [...own.subarray(0, 3)];
  // A ground states metres of the world, whatever carries the ball on it.
  const moves: readonly number[] = surface?.isGround ? [0, 0, 0] : carried;
  /** Places against the solid, from the begin on. */
  const places: (readonly number[])[] = [];
  const state: Float64Array = new Float64Array(STATE);
  for (const way of run) {
    const keep = (seconds: number, ahead: number): void => {
      places.push(origin.map((one, axis) =>
        state[axis]! - one + ahead * state[7 + axis]! - (seconds + ahead) * moves[axis]! -
        (surface?.isGround ? 0 : seconds * (seconds / 2 + ahead) * gain[axis]! +
          seconds * seconds * (seconds / 6 + ahead / 2) * (jerk?.[axis] ?? 0))));
    };
    way.read(way.start, state, "right");
    keep(way.start - start, 0);
    keep(way.start - start, (way.end - way.start) / (way.pull && !jerk ? 2 : 3));
    way.read(way.end, state, "left");
    if (!way.pull || jerk) keep(way.end - start, (way.start - way.end) / 3);
    keep(way.end - start, 0);
  }
  // The rectangle lies along the way from the begin to the end.
  const gone: readonly number[] = places[places.length - 1]!;
  const over: number = AutoMovieGeometryVectorsOperations.dot(gone, normal);
  const along: readonly number[] = gone.map((one, axis) => one - over * normal[axis]!);
  const size: number = AutoMovieGeometryVectorsOperations.norm(along);
  const [, { x, y, z }] = spanTouch({ x: normal[0], y: normal[1], z: normal[2] });
  const ahead: readonly [number, number, number] = size > near
    ? [along[0]! / size, along[1]! / size, along[2]! / size]
    : [x, y, z];
  const aside: readonly [number, number, number] = AutoMovieGeometryVectorsOperations.cross(normal, ahead);
  const span = (axis: readonly number[]): readonly [number, number] => {
    const all: readonly number[] = places.map((one) => AutoMovieGeometryVectorsOperations.dot(one, axis));
    return [Math.min(...all) - beside, Math.max(...all) + beside];
  };
  const [lengths, widths]: readonly (readonly [number, number])[] = [span(ahead), span(aside)];
  const at = (length: number, width: number): readonly number[] =>
    origin.map((one, axis) => one + length * ahead[axis]! + width * aside[axis]!);

  if (surface === null) {
    for (const length of lengths!)
      for (const width of widths!) {
        own.set(at(length, width));
        const { gap, normal: there }: IFlightTouch = readGap(given, own, solid, start);
        const change: readonly number[] = there.map((one, axis) => one - normal[axis]!);
        if (Math.abs(gap) > near || AutoMovieGeometryVectorsOperations.dot(change, change) > Number.EPSILON) return Infinity;
      }
    return 2 * Math.sqrt(Number.EPSILON);
  }
  const middle: number = (widths![0] + widths![1]) / 2;
  const [from, to]: readonly ReturnType<typeof placeOnSurface>[] = lengths!.map((length) => {
    const [px, py, pz]: readonly number[] = at(length, middle);
    return placeOnSurface(surface, solids[solid]!, start, { x: px!, y: py!, z: pz! });
  });
  const rise: number = Math.max(...places.map((one) => Math.abs(AutoMovieGeometryVectorsOperations.dot(one, normal))));
  const off: number = upperTotal(upperHypot3((widths![1] - widths![0]) / 2, rise + near, 0), from!.blur, to!.blur);
  const { ground }: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTurn =
    AutoMovieGeometrySurfaceGapOperations.boundSurfaceGapTurn(surface.body, from!.point, to!.point, surface.work, off);
  return ground === null ? Infinity : 2 * ground;
}
