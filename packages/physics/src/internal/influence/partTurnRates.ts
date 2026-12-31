import { SPARE } from "../free-flight/SPARE";
import type { IRates } from "./IRates";
import { addRates } from "./addRates";
import { composeRates } from "./composeRates";
import { multiplyRates } from "./multiplyRates";
import { powerRates } from "./powerRates";
import { rateOfRates } from "./rateOfRates";
import { scaleRates } from "./scaleRates";

/**
 * Bound the turn by a share of the least turn that takes one unit vector into another one, by how much longer each rate of it
 * can make a vector.
 *
 * With both vectors `a` and `b` and the unit vector `m` along `a + b` the whole turn is the quaternion `q = -m a`, whose half angle
 * `h` has the cosine `c = |a + b| / 2`. It is not above a quarter turn. Then the share `s` of it is
 * `cos(s h) + s v (sin(s h) / (s h)) (h / sin h)` with the vector part `v` of `q`. Both functions of `s h` are series in its square,
 * so nothing here is singular but `a + b` where both point against each other. `h / sin h = ∫ dx / (x² + 2 x c + 1)` over all `x`
 * above 0 gives its orders in `c`: the one of order `n` is at most the function over `(1 + c)ⁿ`. The rate of `h²` is
 * `-2 (h / sin h)` times that of `c`.
 *
 * @param from The first vector.
 * @param to The other one.
 * @param least The least dot product of both.
 * @param share The share, from 0 to 1.
 */
export function partTurnRates(from: IRates, to: IRates, least: number, share: IRates): IRates {
  const sum: IRates = addRates(from, to);
  const square: IRates = multiplyRates(sum, sum);
  /** The least of the squared length of the sum, whose roundings are those of two unit vectors. */
  const floor: number = Math.max(0, 2 + 2 * least - 8 * SPARE);
  const middle: IRates = unitOf(multiplyRates(sum, powerRates(square, floor, -1 / 2)));
  const whole: IRates = unitOf(multiplyRates(middle, from));
  if (share.rest === 0 && share.terms.every((term, order) => term === (order === 0 ? 1 : 0)))
    return multiplyRates(whole, whole);

  const cosine: number = Math.min(1, Math.sqrt(floor) / 2) * (1 - SPARE);
  const half: IRates = scaleRates(powerRates(square, floor, 1 / 2), 1 / 2);
  /** `h / sin h` is `π / 2` at a quarter turn and 1 without one, and convex in the cosine between both. */
  const widens: number = (Math.PI / 2 - (Math.PI / 2 - 1) * cosine) * (1 + SPARE);
  const { terms: [start, ...cosines], rest: loose }: IRates = half;
  const widen: IRates = scaleRates(
    powerRates({ terms: [1 + start!, ...cosines], rest: loose }, 1 + cosine, -1),
    widens * (1 + cosine),
  );
  const { terms: opens, rest: jumps }: IRates = scaleRates(multiplyRates(rateOfRates(half), widen), 2);
  const angle: IRates = {
    terms: [
      Math.min(Math.PI * Math.PI / 4, widens * widens * (1 - cosine * cosine)) * (1 + SPARE),
      ...opens.map((term, order) => (term / (order + 1)) * (1 + SPARE)),
    ],
    rest: jumps,
  };
  const turned: IRates = multiplyRates(multiplyRates(share, share), angle);
  return ((part: IRates): IRates => multiplyRates(part, part))(
    unitOf(addRates(
      composeRates(turned, COSINE),
      multiplyRates(multiplyRates(whole, share), multiplyRates(composeRates(turned, SINE), widen)),
    )),
  );
}

/** Take a value for one whose size is known to be 1. */
function unitOf({ terms: [, ...others], rest }: IRates): IRates {
  return { terms: [1 + SPARE, ...others], rest };
}

/**
 * Greatest Taylor coefficients of `cos √w` for `w` from 0 to `π² / 4`. The series of each one alternates and falls from its first
 * term on, which is `1 / (2 n)!`. At order 0 the cosine itself is at most 1.
 */
const COSINE: readonly number[] = [1, 1 / 2, 1 / 24, 1 / 720, 1 / 40_320, 1 / 3_628_800];

/** The same of `sin √w / √w`, whose first terms are `1 / (2 n + 1)!`. */
const SINE: readonly number[] = [1, 1 / 6, 1 / 120, 1 / 5040, 1 / 362_880, 1 / 39_916_800];
