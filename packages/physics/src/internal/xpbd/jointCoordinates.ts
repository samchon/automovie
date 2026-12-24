import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export function jointCoordinates(
  q: IAutoMovieQuaternion,
  order: IAutoMoviePhysicalJointAxis["axis"][] | undefined,
): IAutoMovieVector3 {
  type Axis = IAutoMoviePhysicalJointAxis["axis"];
  const axes: Axis[] = ["x", "y", "z"];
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
      angles[i] =
        sign * Math.atan2(2 * (x * q.w - y * z), 1 - 2 * (x * x + y * y));
      angles[k] =
        sign * Math.atan2(2 * (z * q.w - x * y), 1 - 2 * (y * y + z * z));
    } else {
      angles[i] =
        sign * Math.atan2(2 * (y * z + x * q.w), 1 - 2 * (x * x + z * z));
    }
  } else {
    // Newton f895949f xpbd/kernels.py:1361-1378. Project the relative
    // quaternion onto each twist axis. Choose the same hemisphere for ±q.
    const sign: number = (q.w || q.x || q.y || q.z) < 0 ? -1 : 1;
    for (const axis of axes)
      angles[axis] =
        q[axis] === 0 ? 0 : 2 * Math.atan2(sign * q[axis], sign * q.w);
  }
  return angles;
}
