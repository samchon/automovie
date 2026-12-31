import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import { turnVector } from "../influence/turnVector";
import type { ILoosePressed } from "./ILoosePressed";
import type { ILooseSunken } from "./ILooseSunken";
import { pressFace } from "./pressFace";
import { pressLine } from "./pressLine";

/**
 * List the places at which a convex solid presses a surface that is no one plane, from the depth
 * of each of its corners.
 *
 * Between its corners the depth of a face is taken as even, which is exact over a flat part of
 * the surface. A face that looks away from the surface presses nothing.
 *
 * @param frame Frame of the convex solid.
 * @param corners How each of its corners lies in the surface.
 * @param into 1 when the normals lead out of the convex solid, -1 when they lead into it.
 * @param levels Depths at which the pressure of the layers of both changes.
 */
export function pressCorners(
  { faces, starts, loops, radius }: AutoMovieGeometrySeparationOperations.ISeparationCore,
  frame: Float64Array,
  corners: readonly ILooseSunken[],
  into: 1 | -1,
  levels: readonly number[],
): readonly ILoosePressed[] {
  if (starts.length < 2)
    return pressLine(corners.map((one) => ({ ...one, ends: true })), radius);
  const found: ILoosePressed[] = [];
  for (let face: number = 0; face + 1 < starts.length; ++face) {
    const own: readonly ILooseSunken[] = [...loops.subarray(starts[face], starts[face + 1])].map(
      (corner) => corners[corner],
    );
    if (own.every(({ depth }) => depth <= 0)) continue;
    const out: readonly number[] = turnVector(
      frame,
      { x: faces[4 * face], y: faces[4 * face + 1], z: faces[4 * face + 2] },
      1,
    );
    const looks: number = own.reduce(
      (sum, { normal }) => sum + into * (normal[0] * out[0] + normal[1] * out[1] + normal[2] * out[2]),
      0,
    );
    if (looks > 0) found.push(...pressFace(own, levels));
  }
  return found;
}
