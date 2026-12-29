import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieRecoveryPhotoSource,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import type { IPhotoRow } from "./IPhotoRow";
import type { IPhotoSolution } from "./IPhotoSolution";

/**
 * Prepare a solver for every axis of one family from the marked lengths across
 * scaled photos.
 *
 * Photos that show one axis alone give their weighted mean directly. Otherwise
 * the coupled least-squares decomposition and nonlinear refinement are computed
 * once per prepared family and reused across every queried axis without
 * repeating row lookups.
 */
export function preparePhotoFamilyMeasure(
  rows: readonly IScaledRow[],
): (axis: number) => IPhotoSolution | "undetermined" | "contradicting" | null {
  const axisCount: number = rows[0]?.row.family.fields.length ?? 0;
  const shownByAxis: IIndexedRow[][] = Array.from(
    { length: axisCount },
    (): IIndexedRow[] => [],
  );
  // Read every row's coefficients once and keep plain numeric copies for coupled solves.
  const coefficients: number[][] = new Array<number[]>(rows.length);
  for (let index: number = 0; index < rows.length; ++index) {
    const item: IScaledRow = rows[index]!;
    const src: readonly number[] = item.row.coefficients;
    const copy: number[] = new Array<number>(src.length);
    for (let axis: number = 0; axis < src.length; ++axis) {
      const share: number = src[axis]!;
      copy[axis] = share;
      if (share !== 0 && axis < axisCount)
        shownByAxis[axis]!.push({ item, index });
    }
    coefficients[index] = copy;
  }

  let coupled: ICoupledBase | null = null;
  let refined: ICoupledRefined | "contradicting" | null = null;

  function ensureBase(power: number): ICoupledBase {
    if (coupled !== null) return coupled;
    let size: number = 0;
    for (let i: number = 0; i < rows.length; ++i) {
      const absLen: number = Math.abs(rows[i]!.length);
      if (absLen > size) size = absLen;
    }
    const lengths: number[] = rows.map(
      ({ length }: IScaledRow): number => length / size,
    );
    const design: number[][] = coefficients.map((row: number[]): number[] =>
      row.map((share: number): number =>
        power === 1 ? share : AutoMovieGeometryMath.pow(share, power),
      ),
    );
    const initial: ILeast = least(
      design,
      lengths.map((length: number): number =>
        power === 1 ? length : AutoMovieGeometryMath.pow(length, power),
      ),
    );
    coupled = { power, size, lengths, design, initial };
    return coupled;
  }

  function ensureRefined(base: ICoupledBase): ICoupledRefined | "contradicting" {
    if (refined !== null) return refined;
    let solved: ILeast = base.initial;
    let powers: number[] = solved.solution;
    const { design, lengths, power } = base;
    function predict(row: readonly number[]): number {
      let sum: number = 0;
      for (let k: number = 0; k < row.length; ++k) sum += row[k]! * powers[k]!;
      return sum;
    }
    // Each step fits the lengths themselves, not their powers. The steps shrink until rounding stops them.
    for (let last: number = Infinity; power !== 1; ) {
      const predicted: number[] = design.map(predict);
      if (predicted.some((value: number): boolean => value <= 0)) {
        refined = "contradicting";
        return refined;
      }
      solved = least(
        design.map((row: readonly number[], i: number): number[] => {
          const slope: number =
            AutoMovieGeometryMath.pow(predicted[i]!, 1 / power - 1) / power;
          return row.map((value: number): number => value * slope);
        }),
        lengths.map(
          (length: number, i: number): number =>
            length - AutoMovieGeometryMath.pow(predicted[i]!, 1 / power),
        ),
      );
      const step: number = AutoMovieGeometryMath.norm(solved.solution);
      if (step >= last) break;
      powers = powers.map(
        (value: number, k: number): number => value + solved.solution[k]!,
      );
      last = step;
    }
    refined = { solved, powers };
    return refined;
  }

  function read(
    { row, view, corrected }: IScaledRow,
    value: number,
  ): IPhotoSolution["readings"][number] {
    const source: AutoMovieRecoveryPhotoSource = corrected
      ? "corrected"
      : row.source;
    return { view, value, source };
  }

  return (
    axis: number,
  ): IPhotoSolution | "undetermined" | "contradicting" | null => {
    const shown: readonly IIndexedRow[] | undefined = shownByAxis[axis];
    if (shown === undefined || shown.length === 0) return null;
    if (shown.every(({ item }: IIndexedRow): boolean => item.row.axis === axis)) {
      let mean: number = 0;
      let weight: number = 0;
      const readings: IPhotoSolution["readings"] = shown.map(
        ({ item, index }: IIndexedRow) => {
          const share: number = coefficients[index]![axis]!;
          const value: number = item.length / share;
          weight += share * share;
          mean += ((value - mean) * share * share) / weight;
          return read(item, value);
        },
      );
      return { value: mean, amplification: 1 / Math.sqrt(weight), readings };
    }

    const family = shown[0]!.item.row.family;
    const base: ICoupledBase = ensureBase(family.power);
    if (!separates(base.initial, axis)) return "undetermined";
    const outcome: ICoupledRefined | "contradicting" = ensureRefined(base);
    if (outcome === "contradicting") return "contradicting";
    const { solved, powers } = outcome;
    const { power, size, lengths, design } = base;
    const { section, fields } = family;
    if (
      powers.some(
        (value: number, k: number): boolean =>
          value <= 0 &&
          (k === axis ||
            (section !== null &&
              fields[k] !== undefined &&
              separates(solved, k))),
      )
    )
      return "contradicting";
    const value: number =
      power === 1
        ? powers[axis]!
        : AutoMovieGeometryMath.pow(powers[axis]!, 1 / power);
    const slope: number =
      power === 1
        ? 1
        : AutoMovieGeometryMath.pow(powers[axis]!, 1 / power - 1) / power;
    function predict(row: readonly number[]): number {
      let sum: number = 0;
      for (let k: number = 0; k < row.length; ++k) sum += row[k]! * powers[k]!;
      return sum;
    }
    return {
      value: value * size,
      amplification:
        slope *
        AutoMovieGeometryMath.norm(
          solved.basis.map(
            ({ vector, singular }): number => vector[axis]! / singular,
          ),
        ),
      readings: shown.map(
        ({ item, index }: IIndexedRow): IPhotoSolution["readings"][number] => {
          const predicted: number =
            power === 1
              ? predict(design[index]!)
              : AutoMovieGeometryMath.pow(predict(design[index]!), 1 / power);
          const share: number =
            power === 1
              ? design[index]![axis]!
              : design[index]![axis]! *
                AutoMovieGeometryMath.pow(value / predicted, power - 1);
          return read(
            item,
            (value + (lengths[index]! - predicted) / share) * size,
          );
        },
      ),
    };
  };
}

/** A marked length in millimetres. */
interface IScaledRow {
  readonly row: IPhotoRow;
  readonly view: number;
  readonly length: number;
  readonly corrected: boolean;
}

interface IIndexedRow {
  readonly item: IScaledRow;
  readonly index: number;
}

interface ILeast {
  readonly solution: number[];
  /** Directions that the rows determine. */
  readonly basis: { readonly vector: readonly number[]; readonly singular: number }[];
  readonly hidden: (readonly number[])[];
}

interface ICoupledBase {
  readonly power: number;
  readonly size: number;
  readonly lengths: readonly number[];
  readonly design: readonly (readonly number[])[];
  readonly initial: ILeast;
}

interface ICoupledRefined {
  readonly solved: ILeast;
  readonly powers: readonly number[];
}

/** The shortest least-squares solution. */
function least(
  rows: readonly (readonly number[])[],
  values: readonly number[],
): ILeast {
  const { singularValues, leftColumns, rightColumns }: IAutoMovieSingularDecomposition =
    decomposeRecoveryMatrix(rows, Number.MAX_SAFE_INTEGER);
  // The rounding of the decomposition cannot be told from a singular value below this.
  const floor: number =
    8 *
    Number.EPSILON *
    Math.max(rows.length, rightColumns.length) *
    singularValues[0]!;
  const solution: number[] = rows[0]!.map((): number => 0);
  const basis: ILeast["basis"] = [];
  const hidden: ILeast["hidden"] = [];
  for (const [i, vector] of rightColumns.entries()) {
    const singular: number = singularValues[i] ?? 0;
    if (singular <= floor) {
      hidden.push(vector);
      continue;
    }
    basis.push({ vector, singular });
    const part: number =
      values.reduce(
        (sum: number, value: number, k: number): number =>
          sum + leftColumns[i]![k]! * value,
        0,
      ) / singular;
    for (const [k, entry] of vector.entries()) solution[k]! += entry * part;
  }
  return { solution, basis, hidden };
}

/** Whether an axis has no part in a direction that no row sees, up to the rounding of that direction. */
function separates({ basis, hidden }: ILeast, axis: number): boolean {
  const error: number =
    (64 * Number.EPSILON * basis[0]!.singular) / basis.at(-1)!.singular;
  return hidden.every(
    (vector: readonly number[]): boolean => Math.abs(vector[axis]!) <= error,
  );
}
