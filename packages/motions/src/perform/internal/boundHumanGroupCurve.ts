import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionBound,
} from "@automovie/engine";

import type { IHumanGroupTranslationCell as ITranslationCell } from "./IHumanGroupTranslationCell";

function bound(
  left: ITranslationCell,
  right: ITranslationCell,
  end: number,
  initial: number,
): number | undefined {
  const extent: number = upper(Math.max(0, end - left.origin));
  let total: number = initial;
  for (const [axis, values] of left.axes.entries()) {
    const other: readonly number[] = right.axes[axis]!;
    let rate: number = 0;
    for (let p: number = Math.max(values.length, other.length) - 1; p > 0; --p) {
      const own: number = values[p] ?? 0;
      const opposite: number = other[p] ?? 0;
      const next: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
        0,
        [p, rate],
        [upper(Math.abs(own - opposite)), extent],
      );
      if (next === undefined) return undefined;
      rate = next;
    }
    const next: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
      total,
      [1],
      [rate],
    );
    if (next === undefined) return undefined;
    total = next;
  }
  return total;
}

function upper(value: number): number {
  return value === 0 ? 0 : AutoMovieEngineMath.adjacentFloat64(value, true);
}

export { bound as boundHumanGroupCurve };
