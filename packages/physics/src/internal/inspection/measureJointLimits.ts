import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryViolationCollector,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerInspection,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placementError } from "./placementError";

export const measureJointLimits: IAutoMovieCompilerInspection["jointLimits"] = (joint, parent, child) => {
  type Axis = IAutoMoviePhysicalJointAxis["axis"];
  const axes: Axis[] = ["x", "y", "z"];
  const { order } = joint;
  const issues = new AutoMovieGeometryViolationCollector();
  for (const { rotation } of [parent, child, joint.parentFrame, joint.childFrame])
    issues.unitQuaternion(joint.id, rotation, "joint frame");
  if (issues.items.length || joint.axes.some(({ minimum, maximum }) =>
    !(minimum >= -Math.PI && minimum <= maximum && maximum <= Math.PI)) ||
    new Set(joint.axes.map((limit) => limit.axis)).size !== joint.axes.length ||
    (order && (order.length !== 3 || new Set(order).size !== 3)))
    return { success: false, value: null, errors: [
      placementError(joint.id, joint.axes, "unit frames and distinct ordered axes with limits in radians"),
    ] };
  if (joint.range || joint.swingTwist)
    return { success: false, value: null, errors: [
      placementError(joint.id, null, "independent angular bounds for per-axis violations of a joint"),
    ] };
  const a: IAutoMovieQuaternion = Q.multiply(parent.rotation, joint.parentFrame.rotation);
  const b: IAutoMovieQuaternion = Q.multiply(child.rotation, joint.childFrame.rotation);
  const q: IAutoMovieQuaternion = Q.normalize(Q.multiply(Q.inverse(a), b));
  const angles: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  if (order) {
    // three.js 7817146e9 src/math/Euler.js:194-314. Permute XYZ into
    // the declared basis, reversing handedness for odd permutations.
    const i: Axis = order[0]!;
    const j: Axis = order[1]!;
    const k: Axis = order[2]!;
    const sign: number = (axes.indexOf(i) + 1) % 3 === axes.indexOf(j) ? 1 : -1;
    const x: number = q[i] * sign;
    const y: number = q[j] * sign;
    const z: number = q[k] * sign;
    const s: number = 2 * (x * z + y * q.w);
    angles[j] = sign * Math.asin(Math.max(-1, Math.min(1, s)));
    if (Math.abs(s) < 0.9999999) {
      angles[i] = sign * Math.atan2(2 * (x * q.w - y * z), 1 - 2 * (x * x + y * y));
      angles[k] = sign * Math.atan2(2 * (z * q.w - x * y), 1 - 2 * (y * y + z * z));
    } else {
      angles[i] = sign * Math.atan2(2 * (y * z + x * q.w), 1 - 2 * (x * x + z * z));
    }
  } else {
    // Newton f895949f xpbd/kernels.py:1361-1378. Project the relative
    // quaternion onto each twist axis. Choose the same hemisphere for ±q.
    const sign: number = (q.w || q.x || q.y || q.z) < 0 ? -1 : 1;
    for (const axis of axes)
      angles[axis] = q[axis] === 0 ? 0 : 2 * Math.atan2(sign * q[axis], sign * q.w);
  }
  return { success: true, value: axes.map((axis) => {
    const angle: number = angles[axis];
    const limit: IAutoMoviePhysicalJointAxis | undefined = joint.axes.find((row) => row.axis === axis);
    const minimum: number = limit?.minimum ?? 0;
    const maximum: number = limit?.maximum ?? 0;
    const violation: number = angle < minimum ? Math.min(minimum - angle, 2 * Math.PI + angle - maximum)
      : angle > maximum ? Math.min(angle - maximum, 2 * Math.PI - angle + minimum) : 0;
    return { axis, angle, violation };
  }) };
};
