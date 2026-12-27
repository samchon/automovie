import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPhotoSubjectFit } from "../../photo/IPhotoSubjectFit";
import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import { recoveryNorm } from "../least-squares/recoveryNorm";
import type { IPhotoFitDesign } from "./IPhotoFitDesign";

/**
 * Say how well each parameter is known at the solution.
 *
 * With the scaled design `J = U S V^T` over the observations and the prior, the
 * covariance of the scaled unknowns is `C = V S^-2 V^T`. The share of the
 * observations is the diagonal of `C J_o^T J_o`, the averaging kernel of
 * Rodgers (Inverse Methods for Atmospheric Sounding, 2000, section 2.4).
 */
export function describePhotoFit(
  parameters: readonly IPhotoSubjectModel.IParameter[],
  values: readonly number[],
  design: IPhotoFitDesign,
): IPhotoSubjectFit.IParameter[] {
  const { directions, scales, held, observed } = design;
  // Directions come from differences of this relative accuracy.
  const noise: number = AutoMovieGeometryMath.pow(Number.EPSILON, 1 / 3);
  /** Product with the covariance, or `null` for a combination that has an undetermined part. */
  function spread(vector: readonly number[]): number[] | null {
    const size: number = recoveryNorm(vector);
    const result: number[] = new Array<number>(vector.length).fill(0);
    for (const { vector: direction, singular } of directions) {
      const part: number = direction.reduce(
        (sum: number, value: number, k: number): number => sum + value * vector[k]!,
        0,
      );
      if (singular === 0) {
        if (Math.abs(part) > noise * size) return null;
        continue;
      }
      for (const [k, value] of direction.entries())
        result[k] =
        result[k]! + (value *
        part) / (singular *
        singular);
    }
    return result;
  }
  function unit(j: number, value: number = 1): number[] {
    const vector: number[] = new Array<number>(scales.length).fill(0);
    vector[j] = value;
    return vector;
  }
  /** Relative change of a parameter for a change of its scaled unknown. */
  function relative(j: number): number {
    return parameters[j]!.step / (values[j]! * scales[j]!);
  }
  let anchor: number | null = null;
  return parameters.map((
    { path, step }: IPhotoSubjectModel.IParameter,
    j: number,
  ): IPhotoSubjectFit.IParameter => {
    const value: number = values[j]!;
    if (held[j])
      return { path, value, source: "limit", deviation: null, share: null };
    const column: number[] | null = spread(unit(j));
    if (column !== null) {
      const share: number = observed.reduce((
        sum: number,
        row: readonly number[],
      ): number =>
        sum + row[j]! * row.reduce((
          dot: number,
          entry: number,
          k: number,
        ): number => dot + entry * column[k]!, 0), 0);
      return {
        path, value, source: share >= 1 / 2 ? "measured" : "prior", share,
        deviation: (step * Math.sqrt(column[j]!)) / scales[j]!,
      };
    }
    const open: IPhotoSubjectFit.IParameter = { path, value, source: "unresolved", deviation: null, share: null };
    if (scales[j] === 0 || value === 0) return open;
    if (anchor === null) {
      anchor = j;
      return open;
    }
    const pair: number[] = unit(j, relative(j));
    pair[anchor] = -relative(anchor);
    const joint: number[] | null = spread(pair);
    if (joint === null) return open;
    const variance: number = pair.reduce((
      sum: number,
      entry: number,
      k: number,
    ): number => sum + entry * joint[k]!, 0);
    const ratio: number = value / values[anchor]!;
    return { ...open, ratio: { to: parameters[anchor]!.path, value: ratio, deviation: Math.abs(ratio) * Math.sqrt(variance) } };
  });
}
