// Adapted from Newton f895949f, Copyright (c) 2025 The Newton Developers.
// SPDX-License-Identifier: Apache-2.0
import { AutoMovieGeometryPhysics as Geometry, AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { prepareSweepAndPrune } from "../spatial-search/prepareSweepAndPrune";
import type { IBody } from "./IBody";
import type { IContact } from "./IContact";
import type { ILink } from "./ILink";
import { boxWitnesses } from "./boxWitnesses";
import { contactDelta } from "./contactDelta";
import { integrateBox } from "./integrateBox";
import { jointDelta } from "./jointDelta";
import { representable } from "./representable";

// Newton newton/tests/test_rigid_contact.py:911-921 generates material
// contacts before prediction. Keep the witnesses fixed over all iterations.
export function prepareBoxStep(
  bodies: IBody[], gravity: Vector, dt: number, iterations: number,
  links: readonly ILink[] = [], excluded: ReadonlySet<number> = new Set(),
): () => IContact[] {
  if (!(dt > 0 && dt <= Number.MAX_VALUE && 1 / dt <= Number.MAX_VALUE) || !representable(gravity))
    throw new RangeError("The native timestep, its reciprocal and gravity must be representable.");
  // Newton xpbd/kernels.py:1883-1901,2352-2379 and test_solver_xpbd.py:2715-2755.
  // Sweep per shape, but accumulate impulses and Jacobi weights per mass.
  const colliders = bodies.flatMap((body) => [
    { body, shape: body.shape, friction: body.friction, extent: body.halfExtents },
    ...(body.attachments ?? []).map((entry) => ({ body, ...entry, extent: undefined })),
  ]);
  const sweep: ReturnType<typeof prepareSweepAndPrune> = prepareSweepAndPrune(colliders.length);
  const bounds: Float64Array = new Float64Array(colliders.length * 6);
  const readBounds = colliders.map(({ extent, shape }) => !extent && shape
    ? Geometry.preparePhysicalShapeBounds(shape) : undefined);
  const pairs = new Map<number, ReturnType<typeof Geometry.prepareShapePairContact>>();
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const basis: Vector[] = [{ ...zero, x: 1 }, { ...zero, y: 1 }, { ...zero, z: 1 }];
  function updateBounds(index: number): void {
    const { body: { center, orientation, axes }, extent: e } = colliders[index]!;
    if (!e) {
      const { min, max } = readBounds[index]!({ position: center, rotation: orientation });
      bounds.set([min.x, min.y, min.z, max.x, max.y, max.z], 6 * index);
      return;
    }
    for (let i: number = 0; i < 3; ++i) axes[i] = Q.rotateVector(orientation, basis[i]!);
    for (let i: number = 0; i < 3; ++i) {
      const offset: number = 6 * index + i;
      const extent: number = Math.abs(V.component(axes[0]!, i)) * e.x +
        Math.abs(V.component(axes[1]!, i)) * e.y + Math.abs(V.component(axes[2]!, i)) * e.z;
      if (!(Math.abs(V.component(center, i)) + extent <= Number.MAX_VALUE))
        throw new RangeError("The placed box exceeds the representable world.");
      bounds[offset] = V.component(center, i) - extent;
      bounds[offset + 3] = V.component(center, i) + extent;
    }
  }
  for (const [i, { body }] of colliders.entries()) if (!body.inverseMass) updateBounds(i);
  return (): IContact[] => {
    for (let i = 0; i < colliders.length; ++i) if (colliders[i]!.body.inverseMass) updateBounds(i);
    const contacts: IContact[] = [];
    sweep(bounds, (i, j) => {
      const first = colliders[i]!;
      const second = colliders[j]!;
      const a: IBody = first.body;
      const b: IBody = second.body;
      const key: number = i * colliders.length + j;
      if (a === b || excluded.has(a.index * bodies.length + b.index)) return;
      if (!a.inverseMass && !b.inverseMass) return;
      if (first.extent && second.extent) return boxWitnesses(a, b, contacts);
      let pair = pairs.get(key);
      if (!pair) {
        pair = Geometry.prepareShapePairContact(first.shape!, second.shape!);
        pairs.set(key, pair);
      }
      const { pointA, pointB, normal, distance } = pair(
        { position: a.center, rotation: a.orientation }, { position: b.center, rotation: b.orientation },
      );
      if (distance > 0) return;
      contacts.push({
        shapeA: first.shape, shapeB: second.shape,
        friction: !a.inverseMass && a.shape ? second.friction : (first.friction + second.friction) / 2,
        a, b, normal, point: V.prepareLerp(pointA, pointB)(0.5), separation: distance,
        localA: Q.rotateVector(Q.inverse(a.orientation), V.subtract(pointA, a.center)),
        localB: Q.rotateVector(Q.inverse(b.orientation), V.subtract(pointB, b.center)),
        impulse: 0, impulseA: 0, impulseB: 0, delta: 0,
      });
    });
    for (const body of bodies) integrateBox(body, dt, gravity);
    if (!contacts.length && !links.length) return contacts;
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
      if (links.length) {
        for (const body of bodies) {
          body.change = zero;
          body.torque = zero;
          body.count = 0;
        }
        for (const link of links) jointDelta(link, dt);
        for (const body of bodies) integrateBox(body, dt);
      }
    }
    return contacts;
  };
}
