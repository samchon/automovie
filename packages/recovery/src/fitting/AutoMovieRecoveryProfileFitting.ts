import type {
  IAutoMovieEllipticLoft,
  IAutoMovieRecoveryImageProfilesFitting,
  IAutoMovieRecoveryScalarIntervalsSelection,
  IAutoMovieRecoveryScalarProfilesFitting,
  IAutoMovieRecoveryScalarWindow,
} from "@automovie/interface";

/** Fits physical scalar fields and selects saved physical intervals. */
export namespace AutoMovieRecoveryProfileFitting {
  /**
   * Fits aligned-ellipse centres and radii in a common cubic spline space.
   *
   * The millimetre samples contain the two radii followed by the two centres.
   * Their first and last stations bound the common chart. The span count is a
   * positive safe integer and the minimum QR diagonal ratio lies in (0, 1). The
   * returned controls use metres. Invalid input, unsupported fit rank or
   * nonpositive fitted radius controls throw.
   */
  export function fitImageProfiles(
    samples: IAutoMovieRecoveryImageProfilesFitting.ISamples,
    spans: number,
    minimumRankRatio: number,
  ): IAutoMovieRecoveryImageProfilesFitting.IResult {
    const fitted: IAutoMovieRecoveryScalarProfilesFitting.IResult =
      AutoMovieRecoveryProfileFitting.fitScalarProfiles(
        samples,
        spans,
        minimumRankRatio,
      );
    const result: IAutoMovieEllipticLoft = {
      spans: fitted.spans.map(
        (
          span: (typeof fitted.spans)[number],
        ): IAutoMovieEllipticLoft["spans"][number] => {
          if (
            span.profiles.length !== 4 ||
            span.profiles
              .slice(0, 2)
              .some((profile: number[]): boolean =>
                profile.some((value: number): boolean => value <= 0),
              )
          )
            throw new Error(
              "unsupported-profile: fitted radius Bernstein controls must remain positive",
            );
          return {
            interval: {
              lowerY: span.interval[0],
              upperY: span.interval[1],
            },
            radiusX: span.profiles[0],
            radiusZ: span.profiles[1],
            centreX: span.profiles[2],
            centreZ: span.profiles[3],
          };
        },
      ),
    };
    return { loft: result, rankRatio: fitted.rankRatio };
  }

  /**
   * Fits co-charted scalar profiles in a clamped uniform cubic spline space.
   *
   * Each row supplies a finite station and the same number of finite scalar
   * observations, in millimetres. The first and last stations define the
   * increasing fitting interval. Supply at least three more rows than the
   * positive safe-integer span count. The minimum QR diagonal ratio lies in (0,
   * 1). A deficient design or unresolved fit throws. Returned intervals and
   * Bernstein controls use metres.
   */
  export function fitScalarProfiles(
    samples: IAutoMovieRecoveryScalarProfilesFitting.ISamples,
    spans: number,
    minimumRankRatio: number,
  ): IAutoMovieRecoveryScalarProfilesFitting.IResult {
    if (spans < 1 || minimumRankRatio <= 0 || minimumRankRatio >= 1)
      throw new Error(
        "invalid-fit-policy: at least one span and a rank ratio in (0, 1) required",
      );
    const fields: number = samples[0]?.values.length ?? 0;
    if (
      !fields ||
      samples.some(
        (sample: (typeof samples)[number]): boolean =>
          sample.values.length !== fields,
      )
    )
      throw new Error("Complete scalar profile rows required");
    const count: number = spans + 3;
    if (samples.length < count)
      throw new Error(
        "insufficient-fit-support: more physical rows than spline coefficients required",
      );
    const lower: number = samples[0].yMm;
    const upper: number = samples.at(-1)!.yMm;
    const length: number = upper - lower;
    if (
      length <= 0 ||
      samples.some(
        (sample: (typeof samples)[number]): boolean =>
          sample.yMm < lower || sample.yMm > upper,
      )
    )
      throw new Error(
        "invalid-fit-chart: an increasing physical station interval is required",
      );
    const knots: number[] = [0, 0, 0, 0];
    for (let index: number = 1; index < spans; index++) knots.push(index / spans);
    knots.push(1, 1, 1, 1);
    function basis(
      chart: readonly number[],
      degree: number,
      t: number,
    ): number[] {
      const size: number = chart.length - degree - 1;
      if (t === 1) {
        const result: number[] = new Array<number>(size).fill(0);
        result[size - 1] = 1;
        return result;
      }
      const current: Float64Array = Float64Array.from(
        { length: chart.length - 1 },
        (_: unknown, index: number): number =>
          chart[index] <= t && t < chart[index + 1] ? 1 : 0,
      );
      let length: number = current.length;
      for (let order: number = 1; order <= degree; order++) {
        for (let index: number = 0; index < length - 1; index++) {
          const a: number = chart[index + order] - chart[index];
          const b: number = chart[index + order + 1] - chart[index + 1];
          current[index] =
            (a > 0 ? ((t - chart[index]) / a) * current[index] : 0) +
            (b > 0
              ? ((chart[index + order + 1] - t) / b) * current[index + 1]
              : 0);
        }
        length--;
      }
      return Array.from(current.subarray(0, size));
    }
    const matrix: Float64Array[] = Array.from(
      { length: count },
      (): Float64Array => new Float64Array(samples.length),
    );
    const right: Float64Array[] = Array.from(
      { length: fields },
      (): Float64Array => new Float64Array(samples.length),
    );
    for (let row: number = 0; row < samples.length; row++) {
      const weights: number[] = basis(
        knots,
        3,
        (samples[row].yMm - lower) / length,
      );
      for (let column: number = 0; column < count; column++)
        matrix[column][row] = weights[column];
      for (let field: number = 0; field < fields; field++)
        right[field][row] = samples[row].values[field];
    }
    let maximum: number = 0,
      minimum: number = Infinity;
    for (let column: number = 0; column < count; column++) {
      let norm: number = 0;
      const current: Float64Array = matrix[column];
      for (let row: number = column; row < samples.length; row++)
        norm = Math.hypot(norm, current[row]);
      if (norm <= 0)
        throw new Error(
          "rank-deficient-fit: a spline column has no independent support",
        );
      maximum = Math.max(maximum, norm);
      minimum = Math.min(minimum, norm);
      if (minimum / maximum < minimumRankRatio)
        throw new Error(
          "ill-conditioned-fit: spline QR diagonal ratio is below the admitted threshold",
        );
      const alpha: number = current[column] >= 0 ? -norm : norm;
      const reflector: Float64Array = new Float64Array(samples.length - column);
      let squared: number = 0;
      for (let row: number = column; row < samples.length; row++) {
        const value: number = current[row] - (row === column ? alpha : 0);
        reflector[row - column] = value;
        squared += value * value;
      }
      if (squared <= 0)
        throw new Error("singular-fit: unresolved Householder reflector");
      for (let target: number = column + 1; target < count + fields; target++) {
        const values: Float64Array =
          target < count ? matrix[target] : right[target - count];
        let dot: number = 0;
        for (let row: number = column; row < samples.length; row++)
          dot += reflector[row - column] * values[row];
        const factor: number = (2 * dot) / squared;
        for (let row: number = column; row < samples.length; row++)
          values[row] -= factor * reflector[row - column];
      }
      current[column] = alpha;
      for (let row: number = column + 1; row < samples.length; row++)
        current[row] = 0;
    }
    const profiles: number[][] = [];
    for (let field: number = 0; field < fields; field++) {
      const coefficients: number[] = new Array<number>(count).fill(0);
      for (let row: number = count - 1; row >= 0; row--) {
        let value: number = right[field][row];
        for (let column: number = row + 1; column < count; column++)
          value -= matrix[column][row] * coefficients[column];
        coefficients[row] = value / matrix[row][row];
      }
      profiles.push(coefficients);
    }
    function value(
      coefficients: readonly number[],
      t: number,
      derivative: boolean,
    ): number {
      const controls: readonly number[] = derivative
        ? coefficients
            .slice(1)
            .map(
              (next: number, index: number): number =>
                (3 * (next - coefficients[index])) /
                (knots[index + 4] - knots[index + 1]),
            )
        : coefficients;
      const weights: number[] = basis(
        derivative ? knots.slice(1, -1) : knots,
        derivative ? 2 : 3,
        t,
      );
      return controls.reduce(
        (sum: number, control: number, index: number): number =>
          sum + control * weights[index],
        0,
      );
    }
    const result: IFitRecoveryScalarProfilesResultItem[] = [];
    for (let index: number = 0; index < spans; index++) {
      const start: number = index / spans,
        end: number = (index + 1) / spans;
      const controls: [number, number, number, number][] = profiles.map(
        (profile: number[], field: number): [number, number, number, number] => {
          const previous: (typeof result)[number] | undefined = result.at(-1);
          const a: number = previous
            ? previous.profiles[field][3]
            : value(profile, start, false) * 0.001;
          const b: number = value(profile, end, false) * 0.001;
          const coefficients: [number, number, number, number] = [
            a,
            a + (value(profile, start, true) * (end - start)) / 3000,
            b - (value(profile, end, true) * (end - start)) / 3000,
            b,
          ];
          return coefficients;
        },
      );
      result.push({
        interval: [
          index === 0 ? lower * 0.001 : result.at(-1)!.interval[1],
          (lower + length * end) * 0.001,
        ],
        profiles: controls,
      });
    }
    return { spans: result, rankRatio: minimum / maximum };
  }

  /**
   * Selects complete saved slabs by positive overlap with a physical window.
   *
   * Supply at least two finite increasing levels in millimetres and a full
   * permutation of the integer slab indices. Omitting the window selects all
   * slabs in that order. A supplied increasing finite window retains indices
   * whose slab intersects it with positive length. Whole-slab bounds can extend
   * past the window. Invalid levels, ordering or window throw.
   */
  export function selectScalarIntervals(
    levelsMm: readonly number[],
    order: readonly number[],
    windowMm?: Readonly<IAutoMovieRecoveryScalarWindow> | undefined,
  ): IAutoMovieRecoveryScalarIntervalsSelection.IResult {
    if (
      levelsMm.length < 2 ||
      levelsMm.some(
        (value: number, i: number): boolean => i > 0 && value <= levelsMm[i - 1]!,
      )
    )
      throw new Error("Increasing scalar levels are required");
    if (
      order.length !== levelsMm.length - 1 ||
      new Set(order).size !== order.length ||
      order.some((id: number): boolean => id < 0 || id >= order.length)
    )
      throw new Error(
        "Scalar priority must be a complete saved-interval permutation",
      );
    if (windowMm && windowMm.lowerMm >= windowMm.upperMm)
      throw new Error("An increasing physical scalar window is required");
    const intervals: number[] = order.filter(
      (id: number): boolean =>
        !windowMm ||
        (levelsMm[id]! < windowMm.upperMm &&
          levelsMm[id + 1]! > windowMm.lowerMm),
    );
    let lower: number = Infinity,
      upper: number = -Infinity;
    for (const id of intervals) {
      lower = Math.min(lower, levelsMm[id]!);
      upper = Math.max(upper, levelsMm[id + 1]!);
    }
    return {
      intervals,
      windowMm: windowMm ? [windowMm.lowerMm, windowMm.upperMm] : null,
      wholeSlabBoundsMm: intervals.length ? [lower, upper] : null,
      excludedIntervals: order.length - intervals.length,
    };
  }
}

interface IFitRecoveryScalarProfilesResultItem {
  interval: [number, number];
  profiles: [number, number, number, number][];
}
