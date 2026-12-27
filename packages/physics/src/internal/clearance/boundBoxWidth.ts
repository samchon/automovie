import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import { projectCorner } from "./projectCorner";

/**
 * Bound the gap in the direction of the centre witness over a box of joint values.
 *
 * For a corner at r from a joint, the derivative of its projection on n with respect
 * to a turn is bounded by |r × n|, and the second derivative by |r|. The turn also
 * rotates the displacement already made by inner joints by at most their travel times
 * its angle. Add those bounds from the corner back to the common carrier, where n is
 * fixed. A round growth of the corner adds only its radius, whatever the turns.
 *
 * @returns Negative infinity for a missing hull or a moving centre of rotation.
 */
export function boundBoxWidth(
  links: readonly AutoMoviePhysicsClearancePreparing.ILink[],
  { a, b, common }: IClearancePair,
  places: Float64Array,
  normal: Float64Array,
  moves: Float64Array,
  scratch: Float64Array,
): number {
  const { hypot } = AutoMovieGeometryMath;
  const length: number = hypot(normal[0]!, normal[1]!, normal[2]!);
  if (!(length > 0)) return -Infinity;
  const x: number = normal[0]! /
    length, y: number = normal[1]! /
    length, z: number = normal[2]! /
    length;
  const origin: number = 7 * a.link;
  return -reach(a, 1) - reach(b, -1);

  function reach({ link, hull }: IClearancePart, sign: number): number {
    if (!hull?.length) return Infinity;
    let most: number = -Infinity;
    for (let at: number = 0; at < hull.length; at += 4) {
      let scale: number = projectCorner(
        places,
        7 * link,
        origin,
        hull,
        at,
        scratch,
      );
      const px: number = scratch[0]!, py: number = scratch[1]!, pz: number = scratch[2]!;
      let travel: number = 0;
      let projected: number = 0;
      let terms: number = 1;
      for (
        let joint: number = link;
        joint !== common;
        joint = links[joint]!.parent
      ) {
        const slide: number = moves[3 * joint]!;
        const turn: number = moves[3 * joint + 1]!;
        if (turn > 0) {
          if (moves[3 * joint + 2]! > 0) return Infinity;
          const dx: number = px - (places[7 * joint]! - places[origin]!);
          const dy: number = py -
            (places[7 * joint +
            1]! -
            places[origin +
            1]!);
          const dz: number = pz -
            (places[7 * joint +
            2]! -
            places[origin +
            2]!);
          const radius: number = hypot(dx, dy, dz);
          const slope: number = hypot(
            dy * z - dz * y,
            dz * x - dx * z,
            dx * y - dy * x,
          );
          projected += turn * (slope + travel + turn * radius / 2);
          travel += turn * radius;
          scale += turn * (1 + turn) * (scale + radius);
        }
        projected += slide;
        travel += slide;
        ++terms;
      }
      // Cover both quaternion products, the dot and cross products and the
      // accumulated lever terms. The scale grows also where a subtraction cancels.
      const error: number = terms *
        (512 * Number.EPSILON * (scale +
        travel +
        projected) +
        512 * Number.MIN_VALUE);
      most =
        Math.max(most, sign * (x * px + y * py + z * pz) + hull[at + 3]! + projected + error);
    }
    return most;
  }
}
