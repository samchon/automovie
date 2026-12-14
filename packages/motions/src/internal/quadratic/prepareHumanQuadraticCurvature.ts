import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";

/**
 * Prepare to overwrite a disposable buffer with P̄x in band traversal order.
 *
 * The writer takes the variable vector, distinct from `out`, and an n-entry
 * buffer. Every accumulator begins at positive zero, at the diagonal or by a
 * full reset before a scatter.
 */
export function prepareHumanQuadraticCurvature(
  s: IHumanQuadraticBandScaled,
): (x: Float64Array, out: Float64Array) => void {
  const { n, p } = s;
  if (s.band === 0 || s.diagonal)
    return (x: Float64Array, out: Float64Array): void => {
    for (let i: number = 0; i < n; ++i) out[i] = 0 + p[i]![0]! * x[i]!;
  };
  const pattern: IHumanQuadraticBandScaled["pPattern"] = s.pPattern;
  if (pattern !== undefined)
    return (x: Float64Array, out: Float64Array): void => {
    out.fill(0, 0, n);
    for (let i: number = 0; i < n; ++i) {
      const row: Float64Array = p[i]!;
      const xi: number = x[i]!;
      out[i] = out[i]! + row[0]! * xi;
      const end: number = pattern.start[i + 1]!;
      for (let a: number = pattern.start[i]! + 1; a < end; ++a) {
        const j: number = pattern.offsets[a]!;
        const coefficient: number = row[j]!;
        out[i] = out[i]! + coefficient * x[i + j]!;
        out[i + j] = out[i + j]! + coefficient * xi;
      }
    }
  };
  return (x: Float64Array, out: Float64Array): void => {
    out.fill(0, 0, n);
    for (let i: number = 0; i < n; ++i) {
      const row: Float64Array = p[i]!;
      const xi: number = x[i]!;
      out[i] = out[i]! + row[0]! * xi;
      for (let j: number = 1; j < row.length; ++j) {
        const coefficient: number = row[j]!;
        out[i] = out[i]! + coefficient * x[i + j]!;
        out[i + j] = out[i + j]! + coefficient * xi;
      }
    }
  };
}
