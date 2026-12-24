// Adapted from Newton f895949f, Copyright (c) 2025 The Newton Developers.
// SPDX-License-Identifier: Apache-2.0
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ILink } from "./ILink";
import { angularMobility } from "./angularMobility";
import { jointCoordinates } from "./jointCoordinates";

type Axis = IAutoMoviePhysicalJointAxis["axis"];

const JOINT_AXES: readonly Axis[] = Object.freeze(["x", "y", "z"] as const);
const JOINT_BASIS: Readonly<Record<Axis, Vector>> = Object.freeze({
  x: Object.freeze({ x: 1, y: 0, z: 0 }),
  y: Object.freeze({ x: 0, y: 1, z: 0 }),
  z: Object.freeze({ x: 0, y: 0, z: 1 }),
});

// Newton newton/_src/solvers/xpbd/kernels.py:1196-1350,1760-1821,
// solver_xpbd.py:144-147. Passive locked translations and angular stops.
// The linear and angular parts use separate Jacobi relaxation factors.
export function jointDelta(link: ILink, dt: number): void {
  const { parent: a, child: b, parentFrame, childFrame, joint } = link;
  const qa: Rotation = Q.multiply(a.orientation, parentFrame.rotation);
  const qb: Rotation = Q.multiply(b.orientation, childFrame.rotation);
  const ra: Vector = Q.rotateVector(a.orientation, parentFrame.position);
  const rb: Vector = Q.rotateVector(b.orientation, childFrame.position);
  const gap: Vector = V.subtract(V.add(b.center, rb), V.add(a.center, ra));
  for (const letter of JOINT_AXES) {
    const axis: Vector = Q.rotateVector(qa, JOINT_BASIS[letter]);
    const error: number = V.dot(gap, axis);
    const ta: Vector = V.cross(ra, axis);
    const tb: Vector = V.cross(rb, axis);
    const rate: number = V.dot(axis, V.subtract(b.velocity, a.velocity)) + V.dot(tb, b.spin) -
      V.dot(ta, a.spin);
    if (Math.abs(error) <= 1e-9 && Math.abs(rate) <= 1e-9) continue;
    const mobility: number = a.inverseMass +
      b.inverseMass +
      angularMobility(a, ta) +
      angularMobility(b, tb);
    const impulse: number = -error / (dt * mobility);
    a.change = V.addScaled(a.change, axis, -0.7 * impulse);
    b.change = V.addScaled(b.change, axis, 0.7 * impulse);
    a.torque = V.addScaled(a.torque, ta, -0.4 * impulse);
    b.torque = V.addScaled(b.torque, tb, 0.4 * impulse);
  }
  const q: Rotation = Q.normalize(Q.multiply(Q.inverse(qa), qb));
  const angles: Vector = jointCoordinates(q, joint.order);
  const gradients: Partial<Record<Axis, Vector>> = {};
  if (joint.order) {
    // Newton newton/_src/sim/articulation.py:216-249. Duals of the
    // transported intrinsic axes, bounded as the middle turn approaches pi/2.
    const [i, j, k] = joint.order;
    const first: Vector = Q.rotateVector(qa, JOINT_BASIS[i!]);
    const half: number = angles[i!] / 2;
    const turn: Rotation = {
      ...V.scale(JOINT_BASIS[i!], Math.sin(half)),
      w: Math.cos(half),
    };
    const second: Vector = Q.rotateVector(
      Q.multiply(qa, turn),
      JOINT_BASIS[j!],
    );
    const third: Vector = Q.rotateVector(qb, JOINT_BASIS[k!]);
    const cross: Vector = V.cross(second, third);
    const determinant: number = V.dot(first, cross);
    const inverse: number = (determinant < 0 ? -1 : 1) /
      Math.max(1e-4, Math.abs(determinant));
    gradients[i!] = V.scale(cross, inverse);
    gradients[j!] = V.scale(V.cross(third, first), inverse);
    gradients[k!] = V.scale(V.cross(first, second), inverse);
  }
  for (const axis of JOINT_AXES) {
    const limit = joint.axes.find((row) => row.axis === axis);
    const angle: number = angles[axis];
    const error: number = angle -
      Math.max(limit?.minimum ?? 0, Math.min(limit?.maximum ?? 0, angle));
    const passive: number = !error ? (limit?.passiveDamping ?? 0) : 0;
    const motor = !error && limit ? link.motor : undefined;
    if (!error && !passive && !motor) continue;
    let gradient: Vector | undefined = gradients[axis];
    if (!gradient) {
      // xpbd/kernels.py:1361-1391,1475-1488. The independent coordinate
      // 2 atan2(q_axis,w) uses the twist gradient in each selected basis.
      const length: number = q[axis] * q[axis] + q.w * q.w;
      if (length <= 0)
        throw new RangeError("Singular joint twist at " + joint.id);
      const local: Rotation = {
        ...V.scale(JOINT_BASIS[axis], q.w / length),
        w: -q[axis] / length,
      };
      const world: Rotation = Q.multiply(Q.multiply(qa, local), Q.inverse(qb));
      gradient = { x: world.x, y: world.y, z: world.z };
    }
    const mobility: number = angularMobility(a, gradient) +
      angularMobility(b, gradient);
    const speed: number = V.dot(gradient, V.subtract(b.spin, a.spin));
    const compliance: number = passive ? 1 / passive : 0;
    const ratio: number = passive * compliance;
    let impulse: number = -0.4 * (error +
      ratio * speed) /
      ((dt +
      ratio) * mobility +
      compliance / dt);
    if (motor && limit) {
      // Newton f895949f xpbd/kernels.py:1305-1350,1788-1821. A stop
      // supersedes the drive. Do not cap passive damping or a stop impulse.
      const stiffness = limit.stiffness * motor.strength;
      const damping = limit.damping * motor.strength;
      const target = Math.max(
        limit.minimum,
        Math.min(limit.maximum, motor.angles[axis]),
      );
      const offset = stiffness ? angle - target : 0;
      if (stiffness || damping) {
        const alpha = 1 / (stiffness || damping);
        const gamma = alpha * damping;
        const demand = -0.4 * (offset +
          gamma * speed) /
          ((dt +
          gamma) * mobility +
          alpha / dt);
        // JoltPhysics 7f019b73 SwingTwistConstraint.cpp:385-412.
        // Each direction receives the active share of its torque budget
        // (preparePhysicalTrackingTorque, c86e551ac2:51). One pass per substep.
        const scale = motor.strength * dt;
        const lower = -(limit.reverseTorque ?? limit.maximumTorque) * scale;
        const upper = limit.maximumTorque * scale;
        const delivered = Math.max(lower, Math.min(upper, demand));
        if (delivered !== demand && !motor.diagnostic.saturated.includes(axis))
          motor.diagnostic.saturated.push(axis);
        impulse += delivered;
      }
    }
    a.torque = V.addScaled(a.torque, gradient, -impulse);
    b.torque = V.addScaled(b.torque, gradient, impulse);
  }
  a.count = 1;
  b.count = 1;
}
