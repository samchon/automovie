import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBody } from "../xpbd/IBody";
import type { IContact } from "../xpbd/IContact";
import { angularMobility } from "../xpbd/angularMobility";
import { principalProduct } from "../xpbd/principalProduct";

/**
 * Restore the outgoing normal speed after the unilateral position pass.
 *
 * Use the effective mass of Newton f895949f xpbd/kernels.py:1719-1734
 * and the restitution condition of Drake a09e1934 bouncing_ball.h:106-130.
 */
export function deckImpulse(
  { a, b, localA, localB, normal }: IContact, restitution: number,
  incoming: readonly Pick<IBody, "velocity" | "spin" | "orientation">[],
): void {
  function rate(
    body: Pick<IBody, "velocity" | "spin" | "orientation">,
    local: Vector,
  ): number {
    return V.dot(
      normal,
      V.add(
        body.velocity,
        V.cross(body.spin, Q.rotateVector(body.orientation, local)),
      ),
    );
  }
  const closing = rate(incoming[a.index]!, localA) -
    rate(incoming[b.index]!, localB);
  if (closing <= 0) return;
  const difference = restitution * closing -
    (rate(b, localB) -
    rate(a, localA));
  const ta = V.cross(Q.rotateVector(a.orientation, localA), normal);
  const tb = V.cross(Q.rotateVector(b.orientation, localB), normal);
  const impulse = difference /
    (a.inverseMass +
    b.inverseMass +
    angularMobility(a, ta) +
    angularMobility(b, tb));
  function apply(body: IBody, torque: Vector, magnitude: number): void {
    if (!body.inverseMass) return;
    const local = Q.rotateVector(Q.inverse(body.orientation), torque);
    const delta = Q.rotateVector(
      body.orientation,
      principalProduct(body.inverseInertia, local),
    );
    body.spin = V.addScaled(body.spin, delta, magnitude);
    body.velocity =
      V.addScaled(body.velocity, normal, body.inverseMass * magnitude);
  }
  apply(a, ta, -impulse);
  apply(b, tb, impulse);
}
