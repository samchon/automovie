import { advanceNewtonBasis } from "./advanceNewtonBasis";

/** Construct each row exactly once from its predecessor. */
export function buildNewtonBasis(
  degree: number,
): readonly (readonly number[])[] {
  const rows: (readonly number[])[] = [Object.freeze([1])];
  for (let k: number = 0; k < degree; ++k) {
    const row: number[] = [...rows[k]!];
    advanceNewtonBasis(row, k);
    rows.push(Object.freeze(row));
  }
  return Object.freeze(rows);
}
