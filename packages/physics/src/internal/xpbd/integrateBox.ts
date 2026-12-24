// Adapted from Newton f895949f, Copyright (c) 2025 The Newton Developers.
// SPDX-License-Identifier: Apache-2.0
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBody } from "./IBody";
import { principalProduct as product } from "./principalProduct";

// newton/_src/solvers/solver.py:101-145 and xpbd/kernels.py:706-769.
// Free motion and Jacobi corrections both advance the mass centre.
// A correction adds only the change of the gyroscopic term during this pass.
export function integrateBox(body: IBody, dt: number, gravity?: Vector): void {
  if (!body.inverseMass || (!gravity && !body.count)) return;
  const q: IAutoMovieQuaternion = body.orientation;
  const inverse: IAutoMovieQuaternion = Q.inverse(q);
  const w: Vector = Q.rotateVector(inverse, body.spin);
  let linear: Vector;
  let angular: Vector;
  if (gravity) {
    body.velocity = V.addScaled(body.velocity, gravity, dt);
    linear = body.velocity;
    const gyro: Vector = V.cross(w, product(body.inertia, w));
    angular =
      Q.rotateVector(q, V.addScaled(w, product(body.inverseInertia, gyro), -dt));
    body.spin = angular;
  } else {
    linear = V.scale(body.change, body.inverseMass / body.count);
    const delta: Vector = product(
      body.inverseInertia,
      Q.rotateVector(inverse, V.scale(body.torque, 1 / body.count)),
    );
    const gyro: Vector = V.add(
      V.cross(delta, product(body.inertia, V.add(w, delta))),
      V.cross(w, product(body.inertia, delta)),
    );
    angular =
      Q.rotateVector(q, V.addScaled(delta, product(body.inverseInertia, gyro), -dt));
    body.velocity = V.add(body.velocity, linear);
    body.spin = V.add(body.spin, angular);
  }
  body.center = V.addScaled(body.center, linear, dt);
  const dq: IAutoMovieQuaternion = Q.multiply({ ...angular, w: 0 }, q);
  body.orientation = Q.normalize({
    x: q.x + 0.5 * dt * dq.x, y: q.y + 0.5 * dt * dq.y,
    z: q.z + 0.5 * dt * dq.z, w: q.w + 0.5 * dt * dq.w,
  });
  // Explicit gyroscopic integration and quaternion normalization can overflow
  // binary64 or yield NaN under stiff impulses.
  if (
    validComputedVector(body.center) &&
    validComputedVector(body.velocity) &&
    validComputedVector(body.spin) &&
    validComputedVector(body.orientation) &&
    Math.abs(body.orientation.w) <= 1
  )
    return;
  throw new RangeError("The integrated body exceeded the representable state.");
}

function validComputedNumber(n: number): boolean {
  return (n >= 0 || n < 0) && !AutoMovieGeometryMath.overflowsBinary64(n);
}

function validComputedVector(v: Vector): boolean {
  return validComputedNumber(v.x) &&
    validComputedNumber(v.y) &&
    validComputedNumber(v.z);
}
