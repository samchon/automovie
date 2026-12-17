import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/** Replace a key's incident spans and preserve the rest of its prepared curve. */
export function replaceGripSpans(
  curve: IAutoMovieMotionHumanPreparedCurve,
  index: number,
  spans: IAutoMovieMotionHumanPreparedCurve,
): IAutoMovieMotionHumanPreparedCurve {
  const degree: IAutoMovieMotionHumanPreparedCurve["degree"] =
    curve.degree >= spans.degree ? curve.degree : spans.degree;
  const coefficients: number[] = [];
  function append(
    source: IAutoMovieMotionHumanPreparedCurve,
    from: number,
    to: number,
  ): void {
    for (
      let lane: number = from *
      source.width;
      lane < to * source.width;
      ++lane
    )
      for (let power: number = 0; power <= degree; ++power)
        coefficients.push(
          power <= source.degree ? source.coefficients[lane * (source.degree + 1) + power]! : 0,
        );
  }
  append(curve, 0, index - 1);
  append(spans, 0, spans.times.length - 1);
  append(curve, index + 1, curve.times.length - 1);
  return {
    ...curve,
    times: [
      ...curve.times.slice(0, index - 1),
      ...spans.times,
      ...curve.times.slice(index + 2),
    ],
    degree,
    coefficients,
  };
}
