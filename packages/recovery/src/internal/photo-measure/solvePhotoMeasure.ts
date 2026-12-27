import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieRecoveryPhotoSource,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import { recoveryNorm } from "../least-squares/recoveryNorm";
import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import type { IPhotoRow } from "./IPhotoRow";
import type { IPhotoSolution } from "./IPhotoSolution";

/**
 * Least-squares value of one measure from the marked lengths of its family.
 *
 * Photos that show the measure alone give their weighted mean. Otherwise the
 * family's lengths are found together from `length^n = sum |c_k a_k|^n`, and
 * the measure has a value only if the photos separate it from the others.
 *
 * @returns Null where no row shows the measure.
 */
export function solvePhotoMeasure(
  rows: readonly IScaledRow[],
  axis: number,
): IPhotoSolution | "undetermined" | "contradicting" | null {
  const shown: IScaledRow[] = rows.filter(
    ({ row }: IScaledRow): boolean => row.coefficients[axis] !== 0,
  );
  if (shown.length === 0) return null;
  function read(
    { row, view, corrected }: IScaledRow,
    value: number,
  ): IPhotoSolution["readings"][number] {
    const source: AutoMovieRecoveryPhotoSource = corrected
      ? "corrected"
      : row.source;
    return { view, value, source };
  }
  if (shown.every(({ row }: IScaledRow): boolean => row.axis === axis)) {
    let mean: number = 0, weight: number = 0;
    const readings: IPhotoSolution["readings"] = shown.map(
      (item: IScaledRow) => {
        const share: number = item.row.coefficients[axis]!;
        const value: number = item.length / share;
        weight += share * share;
        mean += ((value - mean) * share * share) / weight;
        return read(item, value);
      },
    );
    return { value: mean, amplification: 1 / Math.sqrt(weight), readings };
  }

  const power: number = shown[0]!.row.family.power;
  const size: number = Math.max(
    ...rows.map(({ length }: IScaledRow): number => Math.abs(length)),
  );
  const lengths: number[] = rows.map(
    ({ length }: IScaledRow): number => length / size,
  );
  const design: number[][] = rows.map(({ row }: IScaledRow): number[] =>
    row.coefficients.map((share: number): number => (power === 1
      ? share
      : AutoMovieGeometryMath.pow(share, power))),
  );
  let solved: ILeast = least(
    design,
    lengths.map((length: number): number => (power === 1
      ? length
      : AutoMovieGeometryMath.pow(length, power))),
  );
  if (!separates(solved, axis)) return "undetermined";
  let powers: number[] = solved.solution;
  function predict(row: readonly number[]): number {
    return row.reduce(
      (sum: number, value: number, k: number): number => sum + value * powers[k]!,
      0,
    );
  }
  // Each step fits the lengths themselves, not their powers. The steps shrink until rounding stops them.
  for (let last: number = Infinity; power !== 1; ) {
    const predicted: number[] = design.map(predict);
    if (predicted.some((value: number): boolean => value <= 0))
      return "contradicting";
    solved = least(
      design.map((row: number[], i: number): number[] => {
        const slope: number = AutoMovieGeometryMath.pow(predicted[i]!, 1 / power - 1) / power;
        return row.map((value: number): number => value * slope);
      }),
      lengths.map((length: number, i: number): number => length - AutoMovieGeometryMath.pow(predicted[i]!, 1 / power)),
    );
    const step: number = recoveryNorm(solved.solution);
    if (step >= last) break;
    powers =
      powers.map((value: number, k: number): number => value + solved.solution[k]!);
    last = step;
  }
  // A width cannot be negative, and one impossible width makes the others of its section doubtful.
  const { section, fields } = shown[0]!.row.family;
  if (powers.some((value: number, k: number): boolean =>
    value <= 0 && (k === axis || (section !== null && fields[k] !== undefined && separates(solved, k)))))
    return "contradicting";
  const value: number = power === 1
    ? powers[axis]!
    : AutoMovieGeometryMath.pow(powers[axis]!, 1 / power);
  const slope: number = power === 1
    ? 1
    : AutoMovieGeometryMath.pow(powers[axis]!, 1 / power - 1) / power;
  return {
    value: value * size,
    amplification: slope * recoveryNorm(solved.basis.map((
      { vector, singular },
    ): number => vector[axis]! / singular)),
    readings: shown.map(
      (item: IScaledRow): IPhotoSolution["readings"][number] => {
        const index: number = rows.indexOf(item);
        const predicted: number = power === 1
          ? predict(design[index]!)
          : AutoMovieGeometryMath.pow(predict(design[index]!), 1 / power);
        const share: number = power === 1
          ? design[index]![axis]!
          : design[index]![axis]! * AutoMovieGeometryMath.pow(value / predicted, power - 1);
        return read(
          item,
          (value + (lengths[index]! - predicted) / share) * size,
        );
      },
    ),
  };
}

/** A marked length in millimetres. */
interface IScaledRow {
  readonly row: IPhotoRow;
  readonly view: number;
  readonly length: number;
  readonly corrected: boolean;
}

interface ILeast {
  readonly solution: number[];
  /** Directions that the rows determine. */
  readonly basis: { readonly vector: readonly number[]; readonly singular: number }[];
  readonly hidden: (readonly number[])[];
}

/** The shortest least-squares solution. */
function least(
  rows: readonly (readonly number[])[],
  values: readonly number[],
): ILeast {
  const { singularValues, leftColumns, rightColumns }: IAutoMovieSingularDecomposition =
    decomposeRecoveryMatrix(rows, Number.MAX_SAFE_INTEGER);
  // The rounding of the decomposition cannot be told from a singular value below this.
  const floor: number = 8 *
    Number.EPSILON *
    Math.max(rows.length, rightColumns.length) *
    singularValues[0]!;
  const solution: number[] = rows[0]!.map((): number => 0);
  const basis: ILeast["basis"] = [], hidden: ILeast["hidden"] = [];
  for (const [i, vector] of rightColumns.entries()) {
    const singular: number = singularValues[i] ?? 0;
    if (singular <= floor) {
      hidden.push(vector);
      continue;
    }
    basis.push({ vector, singular });
    const part: number = values.reduce((
      sum: number,
      value: number,
      k: number,
    ): number => sum + leftColumns[i]![k]! * value, 0) /
      singular;
    for (const [k, entry] of vector.entries()) solution[k]! += entry * part;
  }
  return { solution, basis, hidden };
}

/** Whether an axis has no part in a direction that no row sees, up to the rounding of that direction. */
function separates({ basis, hidden }: ILeast, axis: number): boolean {
  const error: number = (64 *
    Number.EPSILON *
    basis[0]!.singular) /
    basis.at(-1)!.singular;
  return hidden.every(
    (vector: readonly number[]): boolean => Math.abs(vector[axis]!) <= error,
  );
}
