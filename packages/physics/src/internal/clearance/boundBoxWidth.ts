import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import { placePoint } from "./placePoint";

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
  const x: number = normal[0]! / length, y: number = normal[1]! / length, z: number = normal[2]! / length;
  return -reach(a, 1) - reach(b, -1);

  function reach({ link, hull }: IClearancePart, sign: number): number {
    if (!hull) return Infinity;
    let most: number = -Infinity;
    for (let at: number = 0; at < hull.length; at += 4) {
      placePoint(places, 7 * link, hull, at, scratch);
      const px: number = scratch[0]!, py: number = scratch[1]!, pz: number = scratch[2]!;
      let travel: number = 0;
      let projected: number = 0;
      for (let joint: number = link; joint !== common; joint = links[joint]!.parent) {
        const slide: number = moves[3 * joint]!;
        const turn: number = moves[3 * joint + 1]!;
        if (turn > 0) {
          if (moves[3 * joint + 2]! > 0) return Infinity;
          const dx: number = px - places[7 * joint]!;
          const dy: number = py - places[7 * joint + 1]!;
          const dz: number = pz - places[7 * joint + 2]!;
          const radius: number = hypot(dx, dy, dz);
          const slope: number = hypot(dy * z - dz * y, dz * x - dx * z, dx * y - dy * x);
          projected += turn * (slope + travel + turn * radius / 2);
          travel += turn * radius;
        }
        projected += slide;
        travel += slide;
      }
      most = Math.max(most, sign * (x * px + y * py + z * pz) + hull[at + 3]! + projected);
    }
    return most;
  }
}
