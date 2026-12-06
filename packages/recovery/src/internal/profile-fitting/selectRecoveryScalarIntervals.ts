import type {
  IAutoMovieRecoveryScalarIntervalsSelection,
  IAutoMovieRecoveryScalarWindow,
} from "@automovie/interface";

/** Selects complete saved slabs by positive overlap with a physical window. */
export function selectRecoveryScalarIntervals(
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
