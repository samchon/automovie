import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactShare } from "./IImpactShare";
import { solveHalfSymmetric } from "./solveHalfSymmetric";

/**
 * Write what the sides of one row do to their bodies.
 *
 * A row is a direction of a turn and one of a way, both about the common point. The
 * speed along it is that of the side `b` minus that of the side `a`.
 *
 * @param prepared The bodies that can answer, `null` for the others.
 * @param sides Each side with the sign with which it enters the row.
 */
export function writeImpactShares(
  bodies: readonly AutoMoviePhysicsImpact.IBody[],
  prepared: readonly (IImpactBody | null)[],
  sides: readonly (readonly [side: AutoMoviePhysicsImpact.ISide, sign: number])[],
  turn: Vector,
  way: Vector,
  origin: Vector,
  needHalf: boolean = true,
): IImpactShare[] {
  // The same translation on both sides contributes nothing to closing
  // speed. Keep the world speed separately for work on each body.
  const first = sides[0]?.[0];
  const drift = first && first.body >= 0 && sides.length === 2 &&
    sides[1]![0].body >= 0 && sides[0]![1] === -sides[1]![1]
    ? bodies[first.body]!.links[first.link]!.linear : null;
  return sides.filter(([{ body }]) => body >= 0).map(
    ([{ body, link, answers }, sign]) => {
      const { origin: own, linear, angular } = bodies[body].links[link];
      const spin: Vector = V.scale(angular, Math3.radians(1));
      const arm: Vector = V.subtract(own, origin);
      const rotation: Vector = V.cross(arm, spin);
      const base: Vector = V.add(drift ? V.subtract(linear, drift) : linear, rotation);
      const turning: number = V.dot(turn, spin);
      const relative: number = sign * (turning + V.dot(way, base));
      const one: IImpactBody | null = prepared[body];
      const read: Float64Array = Float64Array.from(
        one?.movements ?? [],
        (move) =>
          move.link <= link && link <= move.last
            ? sign * (V.dot(turn, move.turn) + V.dot(way, move.way))
            : 0,
      );
      const scale: number =
        Math.abs(turn.x * spin.x) +
        Math.abs(turn.y * spin.y) +
        Math.abs(turn.z * spin.z) +
        Math.abs(way.x * base.x) +
        Math.abs(way.y * base.y) +
        Math.abs(way.z * base.z);
      return {
        body,
        read,
        speed: drift ? sign * (turning + V.dot(way, V.add(linear, rotation))) : relative,
        relative,
        scale,
        moved: null,
        half: needHalf && one ? solveHalfSymmetric(one.mass, read) : null,
        diag: needHalf && one ? (one.mass.diag ?? null) : null,
        answers: answers && one !== null,
      };
    },
  );
}
