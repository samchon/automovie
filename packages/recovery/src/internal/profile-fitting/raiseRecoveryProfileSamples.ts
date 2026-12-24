import type { IAutoMovieRecoveryImageProfileSample } from "@automovie/interface";

/**
 * Give two or three samples the four heights that one cubic span needs. The new
 * samples lie at equal distances on the line or parabola through the given
 * ones, so the cubic runs through these. Four or more samples stay as they are,
 * and one sample gives no interval.
 */
export function raiseRecoveryProfileSamples<Values extends number[]>(
  samples: IAutoMovieRecoveryImageProfileSample<Values>[],
): IAutoMovieRecoveryImageProfileSample<Values>[] {
  if (samples.length >= 4 || samples.length < 2) return samples;
  const first: number = samples[0]!.yMm;
  const last: number = samples[samples.length - 1]!.yMm;
  return [0, 1, 2, 3].map((
    k: number,
  ): IAutoMovieRecoveryImageProfileSample<Values> => {
    const yMm: number = k === 3 ? last : first + ((last - first) * k) / 3;
    const weights: number[] = samples.map((sample, i: number): number =>
      samples.reduce(
        (product: number, other, j: number): number =>
          i === j ? product : (product * (yMm - other.yMm)) / (sample.yMm - other.yMm),
        1,
      ),
    );
    return {
      yMm,
      values: samples[0]!.values.map((_: number, field: number): number =>
        samples.reduce(
          (sum: number, sample, i: number): number => sum + weights[i]! * sample.values[field]!,
          0,
        ),
      ) as Values,
    };
  });
}
