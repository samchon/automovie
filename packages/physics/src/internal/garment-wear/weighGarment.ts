import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

/**
 * Read by how many times heavier a cloth is to be, with the same weight, so that a solve for its rest finds the places
 * within a tolerance.
 *
 * A shape at rest knows no inertia, so its mass is free there. A small step meets each condition once, and what those
 * behind it change stays until the next step. At rest a point is thus off by the way that the tension beside it moves
 * its mass in one step, `T dt² / (m h)` with the tension `T` per width, the mass `m` per area and the edge `h`. That way
 * is asked to be the tolerance.
 *
 * But a heavier cloth of the same weight falls more slowly, and a pull goes through it more slowly, by the root of the
 * stiffness over the mass. So it first falls with its true mass, for which it needs the time of a free fall by its own
 * size, and then needs the time in which a pull passes from one of its ends to the other and back. Where both do not fit
 * into the time that it has, each gets the same share of what it needs. Then its mass is no more than lets the pull pass,
 * its places are known less well than asked, and the solve tells what is left.
 *
 * Cloth that cannot give has no greatest tension, so only what gives counts.
 *
 * @param extension The most that the cloth may give, as a share of its length. More does not fit.
 * @param step Seconds of a small step.
 * @param seconds How long it moves.
 * @param near Metres within which its places are asked.
 * @param weight How fast a fall gets faster, in metres per second squared. Without it nothing falls.
 * @returns The seconds with the true mass, and the factor of at least 1 for all of the mass in those that are left.
 * @reference Barnes, Form finding and analysis of tension structures by dynamic relaxation,
 *   Int. J. Space Structures 14, 1999: a fictitious mass from the stiffness and the step in place of the true one
 */
export function weighGarment(
  { density, stretch, across, shear, panels = [], flat, rest }: IAutoMovieRigLooseSheet & { readonly flat: Float64Array },
  extension: number,
  step: number,
  seconds: number,
  near: number,
  weight: number,
): { readonly falls: number; readonly times: number } {
  let area: number = 0;
  for (let at: number = 0; at < flat.length; at += 6)
    area += Math.abs((flat[at + 2]! - flat[at]!) * (flat[at + 5]! - flat[at + 1]!) -
      (flat[at + 3]! - flat[at + 1]!) * (flat[at + 4]! - flat[at]!)) / 2;
  // Two triangles fill a square over one edge.
  const edge: number = Math.sqrt((2 * area) / (flat.length / 6));
  const own = { density, stretch, across, shear };
  /** Greatest square of the speed at which a pull goes through one of its cloths. */
  const fastest: number = [own, ...panels.map((panel) => ({ ...own, ...panel }))].reduce(
    (most, one) =>
      Math.max(
        most,
        Math.max(one.stretch ?? 0, one.across ?? 0, one.shear ?? 0) / one.density,
      ),
    0,
  );
  const asked: number = (fastest * extension * step * step) / (edge * near);
  if (asked <= 1) return { falls: 0, times: 1 };
  /** Square of the way from one of its ends to the other. */
  let square: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    let [least, most]: [number, number] = [Infinity, -Infinity];
    for (let at: number = axis; at < rest.length; at += 3) {
      least = Math.min(least, rest[at]!);
      most = Math.max(most, rest[at]!);
    }
    square += (most - least) * (most - least);
  }
  const size: number = Math.sqrt(square);
  const fall: number = weight > 0 ? Math.sqrt((2 * size) / weight) : 0;
  const pass: number = 2 * size * Math.sqrt(asked / fastest);
  const falls: number = fall * Math.min(1, seconds / (fall + pass));
  const share: number = Math.min(1, (seconds - falls) / pass);
  return { falls, times: Math.max(1, asked * share * share) };
}
