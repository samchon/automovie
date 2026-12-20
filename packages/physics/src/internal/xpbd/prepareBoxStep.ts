// Adapted from Newton f895949f, Copyright (c) 2025 The Newton Developers.
// SPDX-License-Identifier: Apache-2.0
import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { prepareSweepAndPrune } from "../spatial-search/prepareSweepAndPrune";
import type { IBody } from "./IBody";
import type { IContact } from "./IContact";
import { boxWitnesses } from "./boxWitnesses";
import { contactDelta } from "./contactDelta";
import { integrateBox } from "./integrateBox";

// Newton newton/tests/test_rigid_contact.py:911-921 generates material
// contacts before prediction. Keep the witnesses fixed over all iterations.
export function prepareBoxStep(
  bodies: IBody[], gravity: Vector, dt: number, iterations: number,
): () => IContact[] {
  const sweep: ReturnType<typeof prepareSweepAndPrune> = prepareSweepAndPrune(bodies.length);
  const bounds: Float64Array = new Float64Array(bodies.length * 6);
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const basis: Vector[] = [{ ...zero, x: 1 }, { ...zero, y: 1 }, { ...zero, z: 1 }];
  function updateBounds(body: IBody): void {
    const { center, orientation, halfExtents: e, axes } = body;
    for (let i: number = 0; i < 3; ++i) axes[i] = Q.rotateVector(orientation, basis[i]!);
    for (let i: number = 0; i < 3; ++i) {
      const offset: number = 6 * body.index + i;
      const extent: number = Math.abs(V.component(axes[0]!, i)) * e.x +
        Math.abs(V.component(axes[1]!, i)) * e.y + Math.abs(V.component(axes[2]!, i)) * e.z;
      bounds[offset] = V.component(center, i) - extent;
      bounds[offset + 3] = V.component(center, i) + extent;
    }
  }
  for (const body of bodies) if (!body.inverseMass) updateBounds(body);
  return (): IContact[] => {
    for (const body of bodies) if (body.inverseMass) updateBounds(body);
    const contacts: IContact[] = [];
    sweep(bounds, (i, j) => {
      const a: IBody = bodies[i]!;
      const b: IBody = bodies[j]!;
      if (a.inverseMass || b.inverseMass) boxWitnesses(a, b, contacts);
    });
    for (const body of bodies) integrateBox(body, dt, gravity);
    if (!contacts.length) return contacts;
    for (let iteration: number = 0; iteration < iterations; ++iteration) {
      for (const body of bodies) {
        body.change = zero;
        body.torque = zero;
        body.count = 0;
      }
      for (const contact of contacts) contactDelta(contact, dt);
      // xpbd/kernels.py:2338-2379 reports the harmonic mean when both
      // sides move. Preserve the actual delivery to each side as well.
      for (const contact of contacts) if (contact.delta > 0) {
        const a: number = contact.a.inverseMass ? contact.a.count : 0;
        const b: number = contact.b.inverseMass ? contact.b.count : 0;
        contact.impulse += contact.delta * (a && b ? 2 : 1) / (a + b);
        if (a) contact.impulseA += contact.delta / a;
        if (b) contact.impulseB += contact.delta / b;
      }
      for (const body of bodies) integrateBox(body, dt);
    }
    return contacts;
  };
}
