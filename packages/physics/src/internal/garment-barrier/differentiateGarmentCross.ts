/**
 * Write the gradient and, when given, the Hessian of `|u x w|^2` over the six
 * components of `u` and `w`, and return its value.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Math/Distance/EDGE_EDGE_MOLLIFIER.h`,
 * `Edge_Edge_Cross_Norm2` with its derivatives. A null Hessian asks for the
 * gradient alone.
 */
export function differentiateGarmentCross(
  y: Float64Array,
  gradient: Float64Array,
  hessian: Float64Array | null,
): number {
  gradient.fill(0, 0, 9);
  if (hessian) hessian.fill(0);
  let uu: number = 0;
  let uw: number = 0;
  let ww: number = 0;
  for (let i: number = 0; i < 3; ++i) {
    uu += y[i]! * y[i]!;
    uw += y[i]! * y[3 + i]!;
    ww += y[3 + i]! * y[3 + i]!;
  }
  for (let i: number = 0; i < 3; ++i) {
    const u: number = y[i]!;
    const w: number = y[3 + i]!;
    gradient[i] = 2 * (ww * u - uw * w);
    gradient[3 + i] = 2 * (uu * w - uw * u);
    if (!hessian) continue;
    for (let j: number = 0; j < 3; ++j) {
      const same: number = i === j ? 1 : 0;
      hessian[9 * i + j] = 2 * (ww * same - w * y[3 + j]!);
      hessian[9 * (3 + i) + 3 + j] = 2 * (uu * same - u * y[j]!);
      const mixed: number = 4 * u * y[3 + j]! - 2 * w * y[j]! - 2 * uw * same;
      hessian[9 * i + 3 + j] = mixed;
      hessian[9 * (3 + j) + i] = mixed;
    }
  }
  // Lagrange's identity cancels for nearly parallel edges.
  const nx: number = y[1]! * y[5]! - y[2]! * y[4]!;
  const ny: number = y[2]! * y[3]! - y[0]! * y[5]!;
  const nz: number = y[0]! * y[4]! - y[1]! * y[3]!;
  return nx * nx + ny * ny + nz * nz;
}
