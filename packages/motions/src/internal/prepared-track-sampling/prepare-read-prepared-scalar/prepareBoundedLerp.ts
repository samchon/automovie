import { AutoMovieCoreEnvelope } from "@automovie/core";

export function prepareBoundedLerp(
  from: number,
  to: number,
): (
  weight: number,
) => number {
  // P0811R3 uses a weighted sum across zero and limits the same-sign
  // difference form toward its terminal value.
  // https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2019/p0811r3.html
  if ((from < 0) !== (to < 0))
    return AutoMovieCoreEnvelope.prepareLerp(from, to);
  const distance: number = to - from;
  const limit = from <= to ? Math.min : Math.max;
  return (weight: number): number => limit(to, from + distance * weight);
}
