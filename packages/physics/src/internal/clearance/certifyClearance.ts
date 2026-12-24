import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieCompilerVerdict } from "@automovie/interface";

// hpp-core bc815168 src/continuous-validation/body-pair-collision.cc:70-128,
// tests/test-continuous-validation.cc:134-153. Each endpoint covers a time
// radius of margin / relative speed. Compare their sum without dividing or
// rounding a velocity bound inwards.
export function certifyClearance(
  start: number,
  end: number,
  firstSpeed: number | null,
  secondSpeed: number | null,
  clearance: number,
  error: number,
  distance: (time: number) => number | null,
): IAutoMovieCompilerVerdict {
  const sign: typeof AutoMovieGeometryBinary64Operations.binary64SumProductsSign =
    AutoMovieGeometryBinary64Operations.binary64SumProductsSign;
  function unknown(reason: string): IAutoMovieCompilerVerdict {
    return { type: "undecided", representation: "proxy", reason };
  }
  function violation(filmTime: number): IAutoMovieCompilerVerdict {
    return {
      type: "violation",
      representation: "proxy",
      witness: { filmTime },
    };
  }
  const proof: IAutoMovieCompilerVerdict = {
    type: "proof",
    representation: "proxy",
  };
  if (
    !(start <= end &&
    error >= 0 &&
    [start, end, clearance, error].every(Number.isFinite))
  )
    return unknown("The interval or distance error is invalid.");
  function classify(d: number | null): number {
    if (d === null || !Number.isFinite(d)) return 0;
    if (sign([[d], [error], [-clearance]]) !== 1) return -1;
    return sign([[d], [-error], [-clearance]]) === 1 ? 1 : 0;
  }
  const left: number | null = distance(start);
  const a: number = classify(left);
  if (a < 0) return violation(start);
  const right: number | null = start === end ? left : distance(end);
  const b: number = classify(right);
  if (b < 0) return violation(end);
  if (!a || !b || left === null || right === null)
    return unknown("An endpoint lacks a resolved distance.");
  if (start === end) return proof;
  if (firstSpeed === null || secondSpeed === null || firstSpeed < 0 || secondSpeed < 0 ||
      !Number.isFinite(firstSpeed) || !Number.isFinite(secondSpeed))
    return unknown("Both speed bounds are required over the interval.");
  const stack: [number, number, number, number][] = [[start, left, end, right]];
  while (stack.length) {
    const [lo, dl, hi, dh] = stack.pop()!;
    if (sign([
      [dl], [dh], [-clearance], [-clearance], [-error], [-error],
      [-firstSpeed, hi], [firstSpeed, lo], [-secondSpeed, hi], [secondSpeed, lo],
    ]) === 1) continue;
    const mid: number = lo < 0 && hi > 0 ? (lo + hi) / 2 : lo + (hi - lo) / 2;
    if (mid === lo || mid === hi)
      return unknown(`No representable split remains in [${lo}, ${hi}].`);
    const dm: number | null = distance(mid);
    const state: number = classify(dm);
    if (state < 0) return violation(mid);
    if (!state || dm === null) return unknown(`Unresolved distance at ${mid}.`);
    stack.push([mid, dm, hi, dh], [lo, dl, mid, dm]);
  }
  return proof;
}
