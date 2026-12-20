// Adapted from Newton f895949f, Copyright (c) 2025 The Newton Developers.
// SPDX-License-Identifier: Apache-2.0
import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBody } from "./IBody";
import type { IContact } from "./IContact";
import { principalProduct } from "./principalProduct";

// newton/_src/solvers/xpbd/kernels.py:1708-1740,1909-2079,2184-2200.
// Sliding friction uses the material points' tangential displacement.
// The relaxation is SolverXPBD's rigid_contact_relaxation, solver_xpbd.py:148.
export function contactDelta(contact: IContact, dt: number): void {
  const { a, b, normal } = contact;
  const ra: Vector = Q.rotateVector(a.orientation, contact.localA);
  const rb: Vector = Q.rotateVector(b.orientation, contact.localB);
  const difference: Vector = V.subtract(V.add(b.center, rb), V.add(a.center, ra));
  const gap: number = V.dot(difference, normal);
  contact.delta = 0;
  if (gap >= 0) return;
  contact.separation = Math.min(contact.separation, gap);
  function rotational(body: IBody, torque: Vector): number {
    if (!body.inverseMass) return 0;
    const local: Vector = Q.rotateVector(Q.inverse(body.orientation), torque);
    return V.dot(local, principalProduct(body.inverseInertia, local));
  }
  function project(axis: Vector, error: number, lower: number): number {
    const ta: Vector = V.cross(ra, axis);
    const tb: Vector = V.cross(rb, axis);
    const mobility: number = a.inverseMass + b.inverseMass + rotational(a, ta) + rotational(b, tb);
    const magnitude: number = Math.max(lower, -0.8 * error / (dt * mobility));
    a.change = V.addScaled(a.change, axis, -magnitude);
    b.change = V.addScaled(b.change, axis, magnitude);
    a.torque = V.addScaled(a.torque, ta, -magnitude);
    b.torque = V.addScaled(b.torque, tb, magnitude);
    return magnitude;
  }
  contact.delta = project(normal, gap, 0);
  ++a.count;
  ++b.count;
  const friction: number = !a.inverseMass && a.shape ? b.friction : (a.friction + b.friction) / 2;
  if (friction > 0) {
    const slip: Vector = V.addScaled(difference, normal, -gap);
    const distance: number = V.length(slip);
    if (distance > 0) project(V.scale(slip, 1 / distance), distance, -friction * contact.delta);
  }
}
