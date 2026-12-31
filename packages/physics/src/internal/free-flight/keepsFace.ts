import { AutoMovieGeometrySurfaceGapOperations, AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import type { IFlightCase } from "./IFlightCase";
import type { IFlightChord } from "./IFlightChord";
import type { IFlightSurface } from "./IFlightSurface";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { goesOnLine } from "./goesOnLine";
import { listChords } from "./listChords";
import { placeOnSurface } from "./placeOnSurface";
import { readGap } from "./readGap";
import { readPassing } from "./readPassing";
import { writeRoot } from "./writeRoot";

/** Share of the error by which each straight way may miss the movement. */
const BESIDE: number = 1 / 8;

/**
 * Whether a ball is proved to stay on one flat face over a step, so that the normal is the same all the way.
 *
 * On a convex solid the begin and the end have the same normal, so all of the line between both places lies on that face. A
 * step with constant rates runs within the triangle of its begin, its end and the place that half of the step at the first speed
 * leads to. When that place lies on the face too, all of the triangle does. A straight step that does not turn back
 * needs no such reading.
 *
 * Along triangles the turn of the nearest normal is bounded, for each centre that the movement can reach. A straight step
 * reaches none beside its line but for what its gap changes, whatever its speed does.
 *
 * @param solid Number of the solid, which slides evenly at most.
 * @param way The step, with constant rates and equal normals at its ends.
 * @param normal Unit normal at both ends.
 * @param slope Radians by which the normal may differ without a change that counts.
 */
export function keepsFace(
  given: IFlightCase,
  solid: number,
  way: IFlightWay,
  normal: ArrayLike<number>,
  slope: number,
): boolean {
  const { body, solids, ball, near } = given;
  const surface: IFlightSurface | "open" | null = given.surfaces(solid);
  if (surface === "open") return false;
  const other = solids[solid]!;
  const { start, end } = way;
  const [first, last]: [Float64Array, Float64Array] = [new Float64Array(STATE), new Float64Array(STATE)];
  way.read(start, first, "right");
  way.read(end, last, "left");
  const goes: readonly number[] = readPassing(other, start, first);
  // The solid keeps its speed, so that of the begin counts at the end too.
  const isLine: boolean = goesOnLine(goes, goes.map((one, axis) => one + last[7 + axis]! - first[7 + axis]!));
  if (surface !== null) {
    const chords: readonly IFlightChord[] = isLine
      ? [draw(surface)]
      : listChords(surface, other, way, BESIDE * Math.min(near, ball! / 2));
    return chords.every(({ from, to, off }) => {
      const { ground }: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTurn =
        AutoMovieGeometrySurfaceGapOperations.boundSurfaceGapTurn(surface.body, from, to, surface.work, off);
      // Two normals of the way differ by up to twice of what each may differ from the first one.
      return ground !== null && 2 * ground <= slope;
    });
  }
  if (isLine) return true;
  for (let axis: number = 0; axis < 3; ++axis) first[axis]! += ((end - start) / 2) * goes[axis]!;
  const { gap, normal: there } = readGap(given, writeRoot(body, start, first, 1), solid, start);
  const change: readonly number[] = there.map((one, axis) => one - normal[axis]!);
  return Math.abs(gap) <= near && AutoMovieGeometryVectorsOperations.dot(change, change) <= Number.EPSILON;

  /** Lay one straight way under a step that leaves its line only along the normal. */
  function draw(own: IFlightSurface): IFlightChord {
    const at = (state: Float64Array, second: number, side: "left" | "right"): ReturnType<typeof placeOnSurface> =>
      placeOnSurface(own, other, second, { x: state[0]!, y: state[1]!, z: state[2]! }, side);
    const [from, to]: [ReturnType<typeof placeOnSurface>, ReturnType<typeof placeOnSurface>] = [
      at(first, start, "right"),
      at(last, end, "left"),
    ];
    const moved: readonly number[] = [0, 1, 2].map(
      (axis) => last[axis]! - first[axis]! - (end - start) * (first[7 + axis]! - goes[axis]!),
    );
    const rise: number = Math.abs(AutoMovieGeometryVectorsOperations.dot(moved, normal));
    return { from: from.point, to: to.point, off: rise + Number.EPSILON * AutoMovieGeometryVectorsOperations.norm(moved) + from.blur + to.blur };
  }
}
