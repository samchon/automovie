import { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";

import { upperSum } from "../clearance/upperSum";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightChord } from "./IFlightChord";
import type { IFlightSurface } from "./IFlightSurface";
import type { IFlightWay } from "./IFlightWay";
import { SPARE } from "./SPARE";
import { listChords } from "./listChords";

/** Share of the error by which each straight way may miss the movement. */
const BESIDE: number = 1 / 8;

/**
 * Prove that a ball that moves along a solid meets no ridge and no slot of it between the ends of a step.
 *
 * A mesh or a ground can have a ridge or a slot between two places that look alike. The movement is cut into straight ways,
 * and the least and the greatest distance of the centre from the triangles are bounded along each. The distance changes by
 * no more than the centre moves, so along the movement both are off by at most what it leaves the straight way by. Nothing is
 * asked about its normals here. `keepsFace` bounds them where a step counts as a formula.
 *
 * With an error `e` of at most half of the radius `r` the centre may come as near as `r - e`. Over a slot into which the ball
 * would sink by `e` its sides are `√(2 r e - e²)` away from the middle, so a ball that goes straight over it is
 * `√(r² + 2 r e - e²)` away from them there. More than that is a slot, or the ball has left the surface.
 *
 * A convex solid has neither, so it `stays` without a reading. How deep a step cuts its round side or its edge is bounded by
 * `boundDepth`.
 *
 * @param solid Number of the solid that bears it.
 * @returns `open` where the triangles have neither, but stand for a ground that may be farther from them than what is left of
 *   the error, where nothing bounds the movement, and where the triangles cannot be listed. What cannot be proved within the
 *   error counts as `leaves`.
 */
export function staysOnSurface(
  given: IFlightCase,
  solid: number,
  way: IFlightWay,
): "stays" | "leaves" | "open" {
  const surface: IFlightSurface | "open" | null = given.surfaces(solid);
  if (surface === null) return "stays";
  if (surface === "open") return "open";
  const { solids, distance, near } = given;
  const radius: number = given.ball!;
  const error: number = Math.min(near, radius / 2);
  // A step begins with a gap of up to `distance`, which is no ridge and no slot. That decides only for a ball
  // whose radius is below the error that counts as met.
  const lowest: number = radius - Math.max(error, 2 * distance);
  const highest: number = Math.max(
    Math.sqrt(radius * radius + error * (2 * radius - error)) * (1 - SPARE),
    radius + 2 * distance,
  );
  const { body, work } = surface;
  const chords: readonly IFlightChord[] = listChords(surface, solids[solid]!, way, BESIDE * error);
  if (chords.some(({ off }) => off === Infinity)) return "open";
  let isSure: boolean = true;
  for (const { from, to, off } of chords) {
    const { least, most }: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTurn =
      AutoMovieGeometrySurfaceGapOperations.boundSurfaceGapTurn(body, from, to, work, off);
    // Both distances hold what the movement leaves the way by, and not how far the ground lies beside its triangles.
    const isWithin = (room: number): boolean => least >= upperSum(lowest, room) && upperSum(most, room) <= highest;
    if (!isWithin(0)) return "leaves";
    isSure &&= isWithin(body.spread);
  }
  return isSure ? "stays" : "open";
}
