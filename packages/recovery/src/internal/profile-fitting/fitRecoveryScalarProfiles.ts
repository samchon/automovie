import type { IAutoMovieRecoveryScalarProfilesFitting } from "@automovie/interface";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";
import { MILLIMETRES_PER_METRE } from "../units/MILLIMETRES_PER_METRE";

/** Fits co-charted scalar profiles in a clamped uniform cubic spline space. */
export function fitRecoveryScalarProfiles(
  samples: IAutoMovieRecoveryScalarProfilesFitting.ISamples,
  spans: number,
  minimumRankRatio: number,
): IAutoMovieRecoveryScalarProfilesFitting.IResult {
  if (spans < 1 || minimumRankRatio <= 0 || minimumRankRatio >= 1)
    throw new Error(
      "invalid-fit-policy: at least one span and a rank ratio in (0, 1) required",
    );
  const sampleCount: number = samples.length;
  const fields: number = samples[0]?.values.length ?? 0;
  if (!fields) throw new Error("Complete scalar profile rows required");
  for (let i: number = 0; i < sampleCount; ++i) {
    if (samples[i]!.values.length !== fields)
      throw new Error("Complete scalar profile rows required");
  }
  const count: number = spans + 3;
  if (sampleCount < count)
    throw new RecoverySolverRefusal(
      "missingEvidence",
      "insufficient-fit-support: more physical rows than spline coefficients required",
    );
  const lower: number = samples[0]!.yMm;
  const upper: number = samples[sampleCount - 1]!.yMm;
  const length: number = upper - lower;
  if (length <= 0)
    throw new Error(
      "invalid-fit-chart: an increasing physical station interval is required",
    );
  for (let i: number = 0; i < sampleCount; ++i) {
    const yMm: number = samples[i]!.yMm;
    if (yMm < lower || yMm > upper)
      throw new Error(
        "invalid-fit-chart: an increasing physical station interval is required",
      );
  }
  const knots: number[] = [0, 0, 0, 0];
  for (let index: number = 1; index < spans; index++) knots.push(index / spans);
  knots.push(1, 1, 1, 1);
  const derivKnots: number[] = knots.slice(1, -1);
  const basisScratch: Float64Array = new Float64Array(knots.length - 1);
  function evalBasis(
    chart: readonly number[],
    degree: number,
    t: number,
  ): number {
    const size: number = chart.length - degree - 1;
    if (t === 1) {
      for (let i: number = 0; i < size - 1; ++i) basisScratch[i] = 0;
      basisScratch[size - 1] = 1;
      return size;
    }
    let curLen: number = chart.length - 1;
    for (let index: number = 0; index < curLen; ++index)
      basisScratch[index] =
        chart[index]! <= t && t < chart[index + 1]! ? 1 : 0;
    for (let order: number = 1; order <= degree; ++order) {
      const limit: number = curLen - 1;
      for (let index: number = 0; index < limit; ++index) {
        const ci: number = chart[index]!;
        const cOrder: number = chart[index + order]!;
        const cNext: number = chart[index + 1]!;
        const cOrderNext: number = chart[index + order + 1]!;
        const a: number = cOrder - ci;
        const b: number = cOrderNext - cNext;
        basisScratch[index] =
          (a > 0 ? ((t - ci) / a) * basisScratch[index]! : 0) +
          (b > 0 ? ((cOrderNext - t) / b) * basisScratch[index + 1]! : 0);
      }
      --curLen;
    }
    return size;
  }
  const matrix: Float64Array[] = new Array<Float64Array>(count);
  for (let c: number = 0; c < count; ++c)
    matrix[c] = new Float64Array(sampleCount);
  const right: Float64Array[] = new Array<Float64Array>(fields);
  for (let f: number = 0; f < fields; ++f)
    right[f] = new Float64Array(sampleCount);
  for (let row: number = 0; row < sampleCount; row++) {
    const sample = samples[row]!;
    evalBasis(knots, 3, (sample.yMm - lower) / length);
    for (let column: number = 0; column < count; column++)
      matrix[column]![row] = basisScratch[column]!;
    const vals: readonly number[] = sample.values;
    for (let field: number = 0; field < fields; field++)
      right[field]![row] = vals[field]!;
  }
  let maximum: number = 0,
    minimum: number = Infinity;
  const reflector: Float64Array = new Float64Array(sampleCount);
  for (let column: number = 0; column < count; column++) {
    let norm: number = 0;
    const current: Float64Array = matrix[column]!;
    for (let row: number = column; row < sampleCount; row++)
      norm = Math.hypot(norm, current[row]!);
    if (norm <= 0)
      throw new RecoverySolverRefusal(
        "singular",
        "rank-deficient-fit: a spline column has no independent support",
      );
    if (norm > maximum) maximum = norm;
    if (norm < minimum) minimum = norm;
    if (minimum / maximum < minimumRankRatio)
      throw new RecoverySolverRefusal(
        "singular",
        "ill-conditioned-fit: spline QR diagonal ratio is below the admitted threshold",
      );
    const alpha: number = current[column]! >= 0 ? -norm : norm;
    let squared: number = 0;
    for (let row: number = column; row < sampleCount; row++) {
      const value: number = current[row]! - (row === column ? alpha : 0);
      reflector[row - column] = value;
      squared += value * value;
    }
    if (squared <= 0)
      throw new RecoverySolverRefusal("singular", "singular-fit: unresolved Householder reflector");
    for (let target: number = column + 1; target < count + fields; target++) {
      const values: Float64Array =
        target < count ? matrix[target]! : right[target - count]!;
      let dot: number = 0;
      for (let row: number = column; row < sampleCount; row++)
        dot += reflector[row - column]! * values[row]!;
      const factor: number = (2 * dot) / squared;
      for (let row: number = column; row < sampleCount; row++)
        values[row] = values[row]! - factor * reflector[row - column]!;
    }
    current[column] = alpha;
    for (let row: number = column + 1; row < sampleCount; row++)
      current[row] = 0;
  }
  const profiles: number[][] = new Array<number[]>(fields);
  const derivProfiles: Float64Array[] = new Array<Float64Array>(fields);
  for (let field: number = 0; field < fields; field++) {
    const coefficients: number[] = new Array<number>(count).fill(0);
    const rField: Float64Array = right[field]!;
    for (let row: number = count - 1; row >= 0; row--) {
      let value: number = rField[row]!;
      for (let column: number = row + 1; column < count; column++)
        value -= matrix[column]![row]! * coefficients[column]!;
      coefficients[row] = value / matrix[row]![row]!;
    }
    profiles[field] = coefficients;
    const dCtrl: Float64Array = new Float64Array(count - 1);
    for (let index: number = 0; index < count - 1; ++index)
      dCtrl[index] =
        (3 * (coefficients[index + 1]! - coefficients[index]!)) /
        (knots[index + 4]! - knots[index + 1]!);
    derivProfiles[field] = dCtrl;
  }
  const result: IFitRecoveryScalarProfilesResultItem[] =
    new Array<IFitRecoveryScalarProfilesResultItem>(spans);
  const endWeights: Float64Array = new Float64Array(count);
  const startDerivWeights: Float64Array = new Float64Array(count - 1);
  const endDerivWeights: Float64Array = new Float64Array(count - 1);
  for (let index: number = 0; index < spans; index++) {
    const start: number = index / spans;
    const end: number = (index + 1) / spans;
    const prev: IFitRecoveryScalarProfilesResultItem | undefined =
      index > 0 ? result[index - 1] : undefined;
    const spanStep: number = end - start;
    evalBasis(knots, 3, end);
    for (let i: number = 0; i < count; ++i) endWeights[i] = basisScratch[i]!;
    evalBasis(derivKnots, 2, start);
    for (let i: number = 0; i < count - 1; ++i)
      startDerivWeights[i] = basisScratch[i]!;
    evalBasis(derivKnots, 2, end);
    for (let i: number = 0; i < count - 1; ++i)
      endDerivWeights[i] = basisScratch[i]!;
    if (prev === undefined) evalBasis(knots, 3, start);
    const controls: [number, number, number, number][] = new Array<
      [number, number, number, number]
    >(fields);
    for (let field: number = 0; field < fields; ++field) {
      const profile: number[] = profiles[field]!;
      const dProfile: Float64Array = derivProfiles[field]!;
      let a: number;
      if (prev !== undefined) {
        a = prev.profiles[field]![3];
      } else {
        let sumA: number = 0;
        for (let i: number = 0; i < count; ++i)
          sumA += profile[i]! * basisScratch[i]!;
        a = sumA * METRES_PER_MILLIMETRE;
      }
      let sumB: number = 0;
      for (let i: number = 0; i < count; ++i)
        sumB += profile[i]! * endWeights[i]!;
      const b: number = sumB * METRES_PER_MILLIMETRE;
      let dStart: number = 0;
      let dEnd: number = 0;
      for (let i: number = 0; i < count - 1; ++i) {
        const dc: number = dProfile[i]!;
        dStart += dc * startDerivWeights[i]!;
        dEnd += dc * endDerivWeights[i]!;
      }
      controls[field] = [
        a,
        a + (dStart * spanStep) / (3 * MILLIMETRES_PER_METRE),
        b - (dEnd * spanStep) / (3 * MILLIMETRES_PER_METRE),
        b,
      ];
    }
    result[index] = {
      interval: [
        prev === undefined ? lower * METRES_PER_MILLIMETRE : prev.interval[1],
        (lower + length * end) * METRES_PER_MILLIMETRE,
      ],
      profiles: controls,
    };
  }
  return { spans: result, rankRatio: minimum / maximum };
}

interface IFitRecoveryScalarProfilesResultItem {
  interval: [number, number];
  profiles: [number, number, number, number][];
}
