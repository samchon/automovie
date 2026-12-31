import { AutoMovieGeometryMath } from "@automovie/geometry";

import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import { sizeTimes } from "../influence/sizeTimes";
import type { ILagStretch } from "./ILagStretch";
import type { ILagSum } from "./ILagSum";
import type { ILooseLag } from "./ILooseLag";
import { readLagAnswers } from "./readLagAnswers";

/**
 * Carry the error of a point over one more step of the lag, from that of the next point toward what holds it.
 *
 * Two ways are compared: the one that the step solves from the computed state, and that of the law from its own state. Both have the
 * distance `d` from the next point, along the unit lines `n` and `m`. For the error `e` and that of the next point `q` it follows
 * that `e - q = d (n - m)`, which has no part along the middle `s` of both lines. So the part of `e` along `s` is that of `q`, and
 * the pulls `λ n` and `μ m` that hold the distance differ across `s` by `(λ + μ) (e - q) / 2 d` alone. With `w = e' + r e` the
 * law of a spring that does not swing over gives for the sizes `T` and `W` of `e` and `w` across `s`
 *
 *     T' <= -r T + W + ω |q|,      W' <= -r W + (ℓ + ω²) (T + |q|) + ω (|q'| + r |q|) + ...
 *
 * where `ω` bounds how fast `s` turns and `ℓ` is the size of `(λ + μ) / 2 d`. Both grow with the errors themselves, so the bounds of
 * a step are raised until they hold. An error fades as long as `r²` is greater than `ℓ + ω²`, and those of a straight chain are not
 * multiplied from point to point.
 *
 * The place where the point hangs is only known to `place`. Its rate is taken out of `w`, so that no bound of it is divided by the
 * length of a step.
 *
 * @param sum The errors at the begin of the step, and of the next point over it. Those of this point are written.
 * @returns Greatest metres between both ways within the step. `Infinity` where no bound holds.
 * @reference Hairer, Nørsett and Wanner, Solving Ordinary Differential Equations I, 2nd edition, I.10: bounds of the size of a
 *   difference from an inequality for its rate.
 */
export function carryLagError(
  sum: ILagSum,
  { point, parent }: Pick<ILooseLag.IPoint, "point" | "parent">,
  { rate: r, seconds: h, wide: d, turn, pull, need, off, slip, place, speed, drift, jump, out, ends, leaves, nextEnds }: ILagStretch,
): number {
  const [q, v, gain, shift]: readonly [number, number, number, number] =
    [sum.places[parent]!, sum.speeds[parent]!, sum.gains[parent]!, sum.shifts[parent]!];
  if (Math.max(q, v, gain, place, speed, drift) === Infinity || (r === 0 && drift > 0)) return Infinity;
  const own: number = sum.across[point]!;
  // What the distance takes away at the begin goes along the line of each way, which lies off the middle by half of what both differ.
  const leans: number = (own + q) / (2 * d);
  const across: number = own + out * leans;
  const quick: number = sum.quick[point]! + Math.abs(r - sum.rates[point]!) * own + (jump + shift + r * out) * leans;

  const fades: number = AutoMovieGeometryMath.exp(-r * h);
  /** The integrals of `exp(-r t)` and of `t exp(-r t)`. */
  const slow: number = readLagAnswers(r * h, fades).gain * h * h;
  const even: number = r * slow + h * fades;

  /** Answer the two laws for a held `T` and `|e'|`. No factor of them depends on `W`, so it needs no held bound. */
  const raise = ([side, goes]: Errors): IRaised => {
    const gap: number = side + q;
    const cosine: number = Math.sqrt(1 - (gap / (2 * d)) * (gap / (2 * d)));
    if (!(cosine > 0)) return { errors: [Infinity, Infinity], ends: [Infinity, Infinity], gains: Infinity };
    const whole: number = upperHypot3(side, q, 0);
    const both: number = goes + v;
    const swings: number = (turn + both / (2 * d)) / cosine;
    /** What another rate does, and by how much the pulls of both springs differ. */
    const drifts: number = drift === 0 ? 0 : drift * (off + place + whole) + ((2 * drift) / r) * (slip + speed + goes);
    const pulls: number = 2 * r * (goes + speed) + r * r * (whole + place) + drifts;
    /** By how much the pulls that hold the distances differ. */
    const holds: number = (gap / d) * need + gain + pulls + 2 * turn * both + (both * both) / d;
    const load: number = (pull + holds / 2) / d;
    const feeds: number = load + swings * swings;
    const a: number = 2 * r * place + swings * q;
    const b: number = r * r * place + drifts + feeds * q + swings * (v + r * q + 2 * r * place);
    const { peak, grows, end, lasts, sums, slows }: IAnswers = answer(r, feeds, h, fades, even, slow);
    const [last, lively]: readonly [number, number] = [sizeTimes(a, sums) + sizeTimes(b, slows), sizeTimes(b, sums) + sizeTimes(a * feeds, slows)];
    const most: number = sizeTimes(across, peak) + sizeTimes(quick, grows) + last;
    const fastest: number = sizeTimes(quick, peak) + sizeTimes(across * feeds, grows) + lively;
    return {
      errors: [most, upperHypot3(fastest + r * most + 2 * r * place, v + swings * (most + q), 0)],
      ends: [sizeTimes(across, end) + sizeTimes(quick, lasts) + last, sizeTimes(quick, end) + sizeTimes(across * feeds, lasts) + lively],
      gains: pulls + load * gap + holds,
    };
  };
  let held: Errors = [across, 0];
  let raised: IRaised = raise(held);
  for (let round: number = 0; raised.errors.some((error, k) => !(error <= held[k]!)); ++round) {
    if (round === MOST_ROUNDS || !raised.errors.every((error) => error < Infinity)) return Infinity;
    const [side, goes]: Errors = raised.errors;
    held = [Math.max(held[0], side) * RAISES, Math.max(held[1], goes) * RAISES];
    raised = raise(held);
  }
  const [side, goes]: Errors = held;
  const [last, lively]: readonly [number, number] = raised.ends;

  // What the step misses at its end moves the point, and with it the middle of both lines.
  const moved: number = ends + nextEnds;
  const near: number = (side + q + moved) / (2 * d);
  const cosine: number = Math.sqrt(1 - near * near);
  if (!(cosine > 0)) return Infinity;
  const tilts: number = moved / (2 * d * cosine);
  const whole: number = upperHypot3(side, q, 0);
  sum.across[point] = (last + tilts * whole + ends) * ROUNDED;
  sum.quick[point] = (lively + tilts * (goes + r * whole + 2 * r * place) + leaves + r * ends) * ROUNDED;
  sum.rates[point] = r;
  sum.places[point] = whole * ROUNDED;
  sum.speeds[point] = goes * ROUNDED;
  sum.gains[point] = raised.gains * ROUNDED;
  sum.shifts[point] = shift;
  return sum.places[point]!;
}

/** Greatest `T` and `|e'|`. */
type Errors = readonly [number, number];

interface IRaised {
  readonly errors: Errors;

  /** `T` and `W` at the end. */
  readonly ends: readonly [number, number];

  /** Greatest `|e''|`. */
  readonly gains: number;
}

/** How `T' = -r T + W`, `W' = -r W + k T` answer. */
interface IAnswers {
  /** Greatest `exp(-r t) cosh(√k t)`, and the same with `sinh(√k t) / √k`. */
  readonly peak: number;
  readonly grows: number;

  /** Both at the end. */
  readonly end: number;
  readonly lasts: number;

  /** The integrals of both. */
  readonly sums: number;
  readonly slows: number;
}

/**
 * Bound these answers.
 *
 * `sinh(x) / x` is at most `(2 + cosh(x)) / 3`, whose terms are all greater. Where `k` is below `r²` both answers fade, and their
 * integrals over any time are at most `r / (r² - k)` and `1 / (r² - k)`.
 *
 * @param even The integral of `exp(-r t)` over the step.
 * @param slow That of `t exp(-r t)`.
 */
function answer(r: number, k: number, h: number, fades: number, even: number, slow: number): IAnswers {
  const { exp } = AutoMovieGeometryMath;
  const root: number = Math.sqrt(k);
  const cosh: number = (exp(root * h) + exp(-root * h)) / 2;
  const sinh: number = (2 + cosh) / 3;
  const end: number = (exp((root - r) * h) + exp(-(root + r) * h)) / 2;
  const calm: number = (r - root) * (r + root) * (1 - 4 * SPARE);
  const isCalm: boolean = calm > 0;
  return {
    peak: isCalm ? 1 : cosh,
    grows: Math.min(sinh * (r > 0 ? Math.min(h, 1 / (Math.E * r)) : h), isCalm ? 1 / (Math.E * (r - root)) : Infinity),
    end,
    lasts: (h * (2 * fades + end)) / 3,
    sums: Math.min(cosh * even, isCalm ? r / calm : Infinity),
    slows: Math.min(sizeTimes(sinh, slow), isCalm ? 1 / calm : Infinity),
  };
}

/** Rounds in which the bounds are raised at most. Errors that do not hold by then are too great for the distance. */
const MOST_ROUNDS: number = 40;

/** Factor by which a bound is raised beyond what the others ask for, so that the rounds end. */
const RAISES: number = 1.02;

/** Room for the roundings of these sums, all of whose terms are positive. */
const ROUNDED: number = 1 + 16 * SPARE;
