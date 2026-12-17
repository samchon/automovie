import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { retainsHumanPolynomial } from "../prepared-tracks/retainsHumanPolynomial";

/**
 * A prepared curve moved in time, `t' = offset + scale t`: its key times
 * mapped, and each power p of a segment's own seconds divided by scale^p, so
 * the curve reads at t' what it read at t. Its values and origins are kept.
 * A fallible part collects range loss while preserving the owner's read order.
 *
 * Only internal playback places prepared tracks by translation without a
 * loss handler. After the opening span, distinct action cuts can round to
 * one film second. Keep their rows in order: the segment lookup skips empty
 * interior spans and the last row owns the exact terminal value and hold.
 */
export function retimeHumanCurve(
  curve: IAutoMovieMotionHumanPreparedCurve,
  offset: number,
  scale: number,
  onLoss?: () => void,
): IAutoMovieMotionHumanPreparedCurve {
  let valid: boolean = true;
  let previous: number = -Infinity;
  let previousLocal: number = -Infinity;
  const powers: number[] | undefined = scale === 1 ? undefined : [1, scale];
  const moved: IAutoMovieMotionHumanPreparedCurve = {
    ...curve,
    times: curve.times.map((t: number, index: number): number => {
      const time: number = offset + scale * t;
      if (
        !Number.isFinite(time) ||
        time < previous ||
        (index !== 0 && !Number.isFinite(time - previous))
      )
        valid = false;
      else if (time === previous)
        if (
          index === 1 || scale !== 1 || onLoss !== undefined || t <= previousLocal
        )
          valid = false;
      previousLocal = t;
      previous = time;
      return time;
    }),
    coefficients: curve.coefficients.map(
      (value: number, index: number): number => {
        const power: number = index % (curve.degree + 1);
        if (powers === undefined || power === 0 || value === 0) return value;
        const factor: number = powers[power] ??= Math.pow(scale, power);
        let mapped: number = value;
        // A power can overflow or become subnormal even if the quotient
        // is normal. Successive divisions then stay between its endpoints.
        if (Number.isFinite(factor) && factor >= 2 ** -1022) mapped /= factor;
        else for (let i: number = 0; i < power; ++i) mapped /= scale;
        if (!Number.isFinite(mapped)) valid = false;
        else if (Math.abs(mapped) < 2 ** -1022) {
          let restored: number = mapped;
          for (let i: number = 0; i < power; ++i) restored *= scale;
          if (!retainsHumanPolynomial(0, value, restored)) valid = false;
        }
        return mapped;
      },
    ),
  };
  if (!valid) {
    if (onLoss === undefined) throw new Error("Unrepresentable retimed curve");
    onLoss();
  }
  return moved;
}
