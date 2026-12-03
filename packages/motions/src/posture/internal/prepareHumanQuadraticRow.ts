import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";

/*
 * Add one weighted row outer product to a banded reduced system. The ADMM and
 * polishing systems both use this operation (Stellato et al. 2020, sections 3.1
 * and 4). An ordered row begins at its first equal column, retaining earlier
 * duplicate-column products. Unsorted rows may borrow a factor-only stable
 * column/original-position order: every K(i,j) cell sees the same a-at-i/b-at-j
 * sequence, while other cells' writes commute. Original CSR dot products remain
 * untouched, and absent metadata keeps the original unsorted traversal.
 * Parameter s: Admitted scaled rows, with ordering metadata for their unchanged CSR
 * sequence.
 * Parameter r: Row index in the scaled problem.
 * Returns: The reader adding the row into the upper-band system its caller
 * assembles, distinct from the read-only scaled matrices, at the current rho or
 * polishing row weight, multiplied on the left.
 */
export function prepareHumanQuadraticRow(
  s: IHumanQuadraticBandScaled,
  r: number,
): (k: Float64Array[], w: number) => void {
  const { cols, vals }: IHumanQuadraticBandScaled = s;
  const single: number = s.singleton[r]!;
  if (single >= 0) {
    const coefficient: number = vals[single]!;
    const column: number = cols[single]!;
    return (k: Float64Array[], w: number): void => {
      const row: Float64Array = k[column]!;
      row[0] = row[0]! + w * coefficient * coefficient;
    };
  }
  const begin: number = s.start[r]!;
  const end: number = s.start[r + 1]!;
  const ordered: boolean = s.ordered[r] === 1;
  const order: IHumanQuadraticBandScaled["factorOrder"] = ordered
    ? undefined
    : s.factorOrder;
  if (order !== undefined) {
    const entries: Int32Array = order.entries;
    const orderStart: number = order.start[r] ?? 0;
    return (k: Float64Array[], w: number): void => {
      let first: number = begin;
      for (let a: number = begin; a < end; ++a) {
        const position: number = entries[orderStart + a - begin]!;
        const i: number = cols[position]!;
        const row: Float64Array = k[i]!;
        const weighted: number = w * vals[position]!;
        while (cols[entries[orderStart + first - begin]!]! < i) ++first;
        for (let b: number = first; b < end; ++b) {
          const other: number = entries[orderStart + b - begin]!;
          const offset: number = cols[other]! - i;
          row[offset] = row[offset]! + weighted * vals[other]!;
        }
      }
    };
  }
  if (ordered)
    return (k: Float64Array[], w: number): void => {
      let first: number = begin;
      for (let a: number = begin; a < end; ++a) {
        const i: number = cols[a]!;
        const row: Float64Array = k[i]!;
        const weighted: number = w * vals[a]!;
        while (cols[first]! < i) ++first;
        for (let b: number = first; b < end; ++b) {
          const offset: number = cols[b]! - i;
          row[offset] = row[offset]! + weighted * vals[b]!;
        }
      }
    };
  return (k: Float64Array[], w: number): void => {
    for (let a: number = begin; a < end; ++a) {
      const i: number = cols[a]!;
      const row: Float64Array = k[i]!;
      const weighted: number = w * vals[a]!;
      for (let b: number = begin; b < end; ++b) {
        const j: number = cols[b]!;
        if (j < i) continue;
        const offset: number = j - i;
        row[offset] = row[offset]! + weighted * vals[b]!;
      }
    }
  };
}
