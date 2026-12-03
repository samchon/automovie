import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";

/*
 * Overwrite a disposable buffer with P̄x in the original band traversal.
 * Parameter s: Read-only scaled matrices with canonical upper-band row lengths.
 * Returns: The writer of the product from the current variable vector, distinct
 * from out, into a disposable n-entry buffer of the read; every accumulator
 * begins at positive zero, directly at diagonal production or by full reset
 * before a scatter.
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
      out.fill(0);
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
    out.fill(0);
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
