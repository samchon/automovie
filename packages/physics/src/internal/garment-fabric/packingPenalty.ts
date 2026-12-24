/**
 * Resist a face that shrinks below its packed area by the barrier of Codim-IPC
 * 9c6cbe3a (Apache-2.0), `Library/Math/BARRIER.h`: `-(x - 1)^2 ln x` for a share `x`
 * of the packed area. It starts without a slope, and no face can lose all its area.
 *
 * With `q = uu vv - uv^2`, the squared area ratio, return the energy per unit rest area
 * and write twice its first and four times its second derivative by `q`. The first is
 * negative and the second positive.
 *
 * @param least Share of the rest area at which the face is packed.
 * @param stiffness Newtons per metre.
 */
export function packingPenalty(
  least: number,
  stiffness: number,
  square: number,
  out: Float64Array,
): number {
  if (square >= least * least) return 0;
  const ratio: number = Math.sqrt(square);
  const x: number = ratio / least;
  const log: number = Math.log(x);
  const d: number = x - 1;
  const slope: number = -stiffness / least * (2 * d * log + d * d / x);
  const bend: number = -stiffness / (least *
    least) *
    (2 * log + 4 * d / x -
    d * d / (x *
    x));
  out[0] = slope / ratio;
  out[1] = (bend * ratio - slope) / (square * ratio);
  return -stiffness * d * d * log;
}
