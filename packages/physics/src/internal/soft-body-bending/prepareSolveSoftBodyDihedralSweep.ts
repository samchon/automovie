import { prepareSoftBodyDihedralAngle } from "./prepareSoftBodyDihedralAngle";
import { prepareSoftBodyDihedralGradient } from "./prepareSoftBodyDihedralGradient";

/**
 * Prepare the sweep of compliant dihedral bends over a sheet, in place, each
 * with its own Lagrange multiplier (XPBD: Macklin, Müller and Chentanez 2016, MIG
 * 2016, equations 18 and 17), in the fixed order `softBodyDihedralBends`
 * lists them.
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties.cpp`,
 * `ApplyDihedralBendConstraints`. The constraint is C = theta - theta0, the
 * signed angle between the bend's two triangles (`softBodyDihedralAngle`) less
 * its rest angle, wrapped into [-pi, pi], with the gradients of
 * `softBodyDihedralGradient`. Jolt resets its multipliers every substep; here,
 * as in `prepareSolveSoftBodyCompliantSweep`, the step's sweeps accumulate one
 * multiplier per bend: dlambda = (-C - alpha~ lambda) / (sum_i w_i |grad_i|^2
 * + alpha~), alpha~ = alpha / dt^2, and particle i moves by w_i dlambda
 * grad_i. At zero multiplier this is Jolt's projection. A degenerate edge, a
 * degenerate triangle or a vanishing denominator skips the bend, at Jolt's
 * thresholds.
 */
export function prepareSolveSoftBodyDihedralSweep(
  bends: Int32Array<ArrayBufferLike>,
  restAngle: Float64Array<ArrayBufferLike>,
  compliance: number,
  dt: number,
): (
  predicted: Float64Array<ArrayBufferLike>,
  inverseMass: Float64Array<ArrayBufferLike>,
  lambda: Float64Array<ArrayBufferLike>,
) => void {
  const tilde: number = compliance / (dt * dt);
  const count: number = restAngle.length;
  const v0: Int32Array = new Int32Array(count);
  const v1: Int32Array = new Int32Array(count);
  const v2: Int32Array = new Int32Array(count);
  const v3: Int32Array = new Int32Array(count);
  const rests: Float64Array = new Float64Array(count);
  const angles: ((values: ArrayLike<number>) => number)[] = new Array(count);
  const gradients: ((
    values: ArrayLike<number>,
    out?: Float64Array<ArrayBufferLike>,
  ) => ArrayLike<number> | null)[] = new Array(count);
  for (let at: number = 0; at < count; ++at) {
    const base: number = at * 4;
    const x0: number = bends[base]!;
    const x1: number = bends[base + 1]!;
    const x2: number = bends[base + 2]!;
    const x3: number = bends[base + 3]!;
    v0[at] = x0;
    v1[at] = x1;
    v2[at] = x2;
    v3[at] = x3;
    rests[at] = restAngle[at]!;
    angles[at] = prepareSoftBodyDihedralAngle(x0, x1, x2, x3);
    gradients[at] = prepareSoftBodyDihedralGradient(x0, x1, x2, x3);
  }
  const gradientBuffer: Float64Array<ArrayBuffer> = new Float64Array(12);
  return (
    predicted: Float64Array<ArrayBufferLike>,
    inverseMass: Float64Array<ArrayBufferLike>,
    lambda: Float64Array<ArrayBufferLike>,
  ): void => {
    for (let at: number = 0; at < count; ++at) {
      const gradient: ArrayLike<number> | null = gradients[at]!(
        predicted,
        gradientBuffer,
      );
      if (gradient === null) continue;

      let c: number = angles[at]!(predicted) - rests[at]!;
      if (c > Math.PI) c -= 2 * Math.PI;
      else if (c < -Math.PI) c += 2 * Math.PI;

      const i0: number = v0[at]!;
      const i1: number = v1[at]!;
      const i2: number = v2[at]!;
      const i3: number = v3[at]!;
      const w0: number = inverseMass[i0]!;
      const w1: number = inverseMass[i1]!;
      const w2: number = inverseMass[i2]!;
      const w3: number = inverseMass[i3]!;
      const g0x: number = gradient[0]!;
      const g0y: number = gradient[1]!;
      const g0z: number = gradient[2]!;
      const g1x: number = gradient[3]!;
      const g1y: number = gradient[4]!;
      const g1z: number = gradient[5]!;
      const g2x: number = gradient[6]!;
      const g2y: number = gradient[7]!;
      const g2z: number = gradient[8]!;
      const g3x: number = gradient[9]!;
      const g3y: number = gradient[10]!;
      const g3z: number = gradient[11]!;
      let denominator: number = tilde;
      denominator += w0 * (g0x * g0x + g0y * g0y + g0z * g0z);
      denominator += w1 * (g1x * g1x + g1y * g1y + g1z * g1z);
      denominator += w2 * (g2x * g2x + g2y * g2y + g2z * g2z);
      denominator += w3 * (g3x * g3x + g3y * g3y + g3z * g3z);
      if (denominator < 1e-12) continue;
      const delta: number = (-c - tilde * lambda[at]!) / denominator;
      lambda[at]! += delta;
      const s0: number = w0 * delta;
      const p0: number = i0 * 3;
      predicted[p0]! += s0 * g0x;
      predicted[p0 + 1]! += s0 * g0y;
      predicted[p0 + 2]! += s0 * g0z;
      const s1: number = w1 * delta;
      const p1: number = i1 * 3;
      predicted[p1]! += s1 * g1x;
      predicted[p1 + 1]! += s1 * g1y;
      predicted[p1 + 2]! += s1 * g1z;
      const s2: number = w2 * delta;
      const p2: number = i2 * 3;
      predicted[p2]! += s2 * g2x;
      predicted[p2 + 1]! += s2 * g2y;
      predicted[p2 + 2]! += s2 * g2z;
      const s3: number = w3 * delta;
      const p3: number = i3 * 3;
      predicted[p3]! += s3 * g3x;
      predicted[p3 + 1]! += s3 * g3y;
      predicted[p3 + 2]! += s3 * g3z;
    }
  };
}
