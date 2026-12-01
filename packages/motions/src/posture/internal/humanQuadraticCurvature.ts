import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";

/*
 * Overwrite a disposable buffer with P̄x in the original band traversal.
 * Parameter s: Read-only scaled matrices with canonical upper-band row lengths.
 * Parameter x: Current variable vector, distinct from out.
 * Parameter out: Disposable n-entry product buffer; every accumulator begins at
 * positive zero, directly at diagonal production or by full reset before a
 * scatter.
 */
export function humanQuadraticCurvature(
  s: IHumanQuadraticBandScaled,
  x: Float64Array,
  out: Float64Array,
): void {
  if (s.band === 0 || s.diagonal) {
    for (let i: number = 0; i < s.n; ++i) out[i] = 0 + s.p[i]![0]! * x[i]!;
    return;
  }
  out.fill(0);
  const pattern: IHumanQuadraticBandScaled["pPattern"] = s.pPattern;
  if (pattern !== undefined) {
    for (let i: number = 0; i < s.n; ++i) {
      const row: Float64Array = s.p[i]!;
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
    return;
  }
  for (let i: number = 0; i < s.n; ++i) {
    const row: Float64Array = s.p[i]!;
    const xi: number = x[i]!;
    out[i] = out[i]! + row[0]! * xi;
    for (let j: number = 1; j < row.length; ++j) {
      const coefficient: number = row[j]!;
      out[i] = out[i]! + coefficient * x[i + j]!;
      out[i + j] = out[i + j]! + coefficient * xi;
    }
  }
}
