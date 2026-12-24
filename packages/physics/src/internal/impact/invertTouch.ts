import { AutoMovieGeometryMath as Math3, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactContact } from "./IImpactContact";
import { STILL } from "./STILL";
import { readMassCentre } from "./readMassCentre";
import { refuseImpact } from "./refuseImpact";
import { solveDiskFriction } from "./solveDiskFriction";
import { solveSymmetric } from "./solveSymmetric";

/**
 * Find the speed across a touch from which the body `b` leaves as wanted.
 *
 * The push follows from the mass of `b` and the change of its speed. It must turn `b` as
 * wanted and lie inside the friction. What the touch does at the end is known then, so
 * its speeds before follow from the mobility at the touch without a search: across the
 * normal from the friction at the end, along it from the push that stopped both, whose
 * own friction is known once the speed across is.
 *
 * Where the other side carries mass far from the line of the push, friction may drive its
 * point away along the normal. Then the surfaces would have to part already before a touch
 * that ends in this push, and no arrival gives it.
 *
 * @param target The body `b`, with what the declared pushes did to it.
 * @param axes Normal and the two directions across it.
 * @param origin The common point of moments of `b`, metres.
 * @returns Speed of `b` against `a` along each axis before the touch.
 */
export function invertTouch(
  wanted: AutoMoviePhysicsImpact.IWanted,
  target: IImpactBody,
  contact: IImpactContact,
  axes: readonly [Vector, Vector, Vector],
  point: Vector,
  origin: Vector,
): IAutoMovieStagingResult<[number, number, number]> {
  const { mass, centre, linear, angular } = readMassCentre(target, origin);
  const push: Vector = V.scale(V.subtract(wanted.linear, linear), mass);
  const [along, x, y]: readonly number[] = axes.map((axis) => V.dot(push, axis));
  const rubbed: number = Math.sqrt(x * x + y * y);
  const { friction, restitution, stated, normal, values, coupling, direction: [cosine, sine] } = contact;
  if (!(along > 0) || rubbed > friction * along * (1 + STILL)) {
    const angle: number = Math3.degrees(Math3.atan2(rubbed, along) - (friction === Infinity ? Math.PI / 2 : Math3.atan2(friction, 1)));
    return refuseImpact(
      "missed", angle, "A departure that a push inside the friction of the touch gives",
      `The push that this departure needs lies ${angle.toPrecision(4)} degrees outside the friction of touch ${wanted.touch}.`,
      "Turn the normal of the touch toward the change of speed that is wanted, give the pair more friction, or ask for another departure.",
    );
  }

  const arm: Vector = V.subtract(point, origin);
  const turned: Vector = V.cross(arm, push);
  const change: Float64Array = solveSymmetric(target.mass, Float64Array.of(turned.x, turned.y, turned.z, push.x, push.y, push.z));
  const spin: Vector = V.add(angular, V.create(change[0], change[1], change[2]));
  if (wanted.angular) {
    const goal: Vector = V.scale(wanted.angular, Math3.radians(1));
    const reach: number = V.distance(point, centre);
    const greatest: number = Math.max(V.length(goal), V.length(angular), reach > 0 ? V.length(wanted.linear) / reach : 0);
    if (V.distance(goal, spin) > STILL * greatest) {
      const given: Vector = V.scale(spin, Math3.degrees(1));
      return refuseImpact(
        "missed", [given.x, given.y, given.z], "A turning that the push at this point gives",
        `The push that gives the wanted speed at touch ${wanted.touch} turns the body otherwise than wanted.`,
        "Move the point of the touch, or leave the turning free.",
      );
    }
  }

  const across: readonly [number, number] = [cosine * x + sine * y, cosine * y - sine * x];
  const slip: readonly [number, number] = [
    -(coupling[0] * along + values[0] * across[0]),
    -(coupling[1] * along + values[1] * across[1]),
  ];
  const first: number = along / (1 + restitution);
  const { push: held } = solveDiskFriction(
    values, [slip[0] + coupling[0] * first, slip[1] + coupling[1] * first], friction * first,
  );
  const closing: number = stated
    ? -(normal * along + coupling[0] * across[0] + coupling[1] * across[1]) / (1 + restitution)
    : -(normal * first + coupling[0] * held[0] + coupling[1] * held[1]);
  if (!(closing < 0))
    return refuseImpact(
      "missed", closing, "A push that ends an approach",
      `Before a touch that gives this departure the surfaces of touch ${wanted.touch} would part at ${closing.toPrecision(4)} m/s, so they never meet.`,
      "Ask for a departure nearer to the normal of the touch, or strike with a link whose mass lies nearer behind the touch.",
    );
  return {
    success: true,
    value: [closing, cosine * slip[0] - sine * slip[1], sine * slip[0] + cosine * slip[1]],
  };
}
