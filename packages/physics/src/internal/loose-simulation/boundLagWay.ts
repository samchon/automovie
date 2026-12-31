import { SPARE } from "../free-flight/SPARE";
import type { ILagCourse } from "./ILagCourse";
import type { ILagNoise } from "./ILagNoise";
import type { ILagPaths } from "./ILagPaths";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseState } from "./ILooseState";
import type { readLagAnswers } from "./readLagAnswers";

/**
 * Bound what the distance of a point from the next one adds to the error of its stored way, metres.
 *
 * With `y` as the way that the point would swing freely, `x` as its way at that distance, `p` as that of the next one, and `n` as
 * the unit line from there, the law is `x'' = -2 r (x' - h') - r² (x - h) + λ n`. For `w = x - y` it gives
 *
 *     n · w'' = a = n · (p'' - y'') - |x' - p'|² / d,      w = ∫ K λ n,      K(t) = t exp(-r t).
 *
 * `y''` is known at the begin, and so are the line and its rate. How much `a`, the line and the rates of `x` can change follows
 * from bounds of the third rates of `y` and `p`. These bounds hold each other up, so they are raised until all of them hold.
 *
 * `swingWay` goes along the line of the second that is the centre of `K`. So of `λ n` an even pull along a line that turns evenly
 * is exact, and what it misses is a sum of three products: the pull and the second rate of the line, the rate of the pull and that
 * of the line, and the pull and what the free place tells wrongly of the line at the end. An error of the next point goes on
 * along the line alone, as the distance takes the rest, so the errors along a chain add up and are not multiplied.
 *
 * The cubic by the places and speeds of both ends leaves a way by at most `t³ / 96` of its third rate. That is the integral of
 * the size of its Peano kernel, `(8 / 3) s² (1 - s)³ / (3 - 2 s)² t³ / 2`, at the middle, where it is greatest.
 *
 * @param paths The way of the next point. That of this one is written.
 * @param point The point, which has a next one.
 * @param state Places and speeds of all points at the begin.
 * @param course Where they would hang.
 * @param rate Radians per second at which the step brings the point back.
 * @param wide Its distance from the next one, metres. It does not change.
 * @param noise What the law has beside the step.
 * @param isBeside Whether solids are met. What they pushed off its distance or its speed before the begin is left out then.
 * @returns `Infinity` where no bound holds, as over too long a time.
 * @reference Hairer and Wanner, Solving Ordinary Differential Equations II, 2nd edition, VII.1: the pull that holds a distance
 *   from its second rate. Davis, Interpolation and Approximation, 1975, section 3.7: the kernel of Peano.
 */
export function boundLagWay(
  paths: ILagPaths,
  { point, parent }: Pick<ILooseLag.IPoint, "point" | "parent">,
  state: Pick<ILooseState, "places" | "speeds">,
  course: Pick<ILagCourse, "from" | "speeds" | "gains" | "jerks">,
  rate: number,
  seconds: number,
  wide: number,
  { gain, jerk, fades }: ReturnType<typeof readLagAnswers> & { readonly fades: number },
  noise: ILagNoise,
  isBeside: boolean,
): number {
  const [at, on]: readonly [number, number] = [3 * point, 3 * parent];
  if (wide === 0) {
    // It lies where the next one does.
    for (const own of [paths.places, paths.speeds, paths.gains]) own.copyWithin(at, on, on + 3);
    for (const own of [paths.jerks, paths.noises, paths.ends, paths.leaves]) own[point] = own[parent]!;
    return paths.ends[point]!;
  }
  if (rate === Infinity || Math.max(noise.place, noise.speed, noise.drift, paths.noises[parent]!) === Infinity)
    return Infinity;
  const [h, r]: readonly [number, number] = [seconds, rate];
  const z: number = r * h;
  const read = (values: Float64Array, from: number): Vector => [values[from]!, values[from + 1]!, values[from + 2]!];
  const [place, speed]: readonly Vector[] = [read(state.places, at), read(state.speeds, at)];
  const [next, nextSpeed, nextGain]: readonly Vector[] = [read(paths.places, on), read(paths.speeds, on), read(paths.gains, on)];
  const [nextJerk, loose, nextOff, nextSlip]: readonly number[] = [paths.jerks[parent]!, paths.noises[parent]!, paths.ends[parent]!, paths.leaves[parent]!];

  // The state at the begin. A speed along the line that the distance does not let through is taken away at once.
  const line: Vector = minus(place, next);
  const apart: number = sizeOf(line);
  if (apart === 0) return Infinity;
  const unit: Vector = times(line, 1 / apart);
  const sizes: number = sizeOf(place) + sizeOf(next) + sizeOf(read(course.from, at)) + (sizeOf(speed) + sizeOf(nextSpeed)) * h;
  const blur: number = 64 * SPARE * sizes;
  const out: number = Math.max(0, Math.abs(apart - wide) - blur);
  const slides: Vector = minus(speed, nextSpeed);
  const across: Vector = beside(slides, unit);
  const jumps: number = Math.max(0, Math.abs(dot(slides, unit)) - blur / h);
  const turns: number = sizeOf(across);
  const [off, slips, gains, jerks]: readonly Vector[] = [
    minus(place, read(course.from, at)), minus(speed, read(course.speeds, at)), read(course.gains, at), read(course.jerks, at),
  ];
  const pulls: Vector = byAxis((k) => -2 * r * slips[k] - r * r * off[k]);
  const lead: Vector = minus(pulls, nextGain);
  const turning: Vector = beside(lead, unit);
  const drawn: number = Math.abs(dot(lead, unit) + (turns * turns) / wide);

  // `y''' = j (1 - e) + (2 r³ off + 2 r g + 3 r² slips) e - s r t e` with `e = exp(-r t)`.
  const settles: Vector = byAxis((k) => r * (2 * r * r * off[k] + 2 * gains[k] + 3 * r * slips[k]));
  const swings: Vector = byAxis((k) => r * (r * r * off[k] + gains[k] + r * slips[k]) - jerks[k]);
  const thirdOf = (part: (all: Vector) => number): number =>
    part(jerks) * (1 - fades) + part(settles) + part(swings) * Math.min(z, 1 / Math.E);
  const third: number = thirdOf(sizeOf);
  const thirdAcross: number = thirdOf((all) => sizeOf(beside(all, unit)));

  /** Greatest `|y - h|` and `|y' - h'|`. */
  const grows: number = Math.min(h, 1 / (Math.E * r));
  const drives: number = sizeOf(gains) + sizeOf(jerks) * h;
  const behind: number = sizeOf(off) + sizeOf(slips) * grows + drives * Math.min((h * h) / 2, 1 / (r * r));
  const leaves: number = sizeOf(slips) + (r * sizeOf(off) + sizeOf(slips)) / Math.E + 2 * drives * grows;
  const { drift }: ILagNoise = noise;
  const steady: number = 2 * r * noise.speed + r * r * noise.place + drift * behind + (r > 0 ? (2 * drift * leaves) / r : 0);

  /** Raise all bounds once. Each of them follows from the others over the whole time. */
  const raise = ([quick, w1, w0, pull]: Bounds): IRaised => {
    const goes: number = turns + quick * h;
    const turn: number = goes / wide;
    const leans: number = sizeOf(lead) + (third + nextJerk) * h + loose;
    const changes: number = third + nextJerk + turn * leans + (2 * goes * quick) / wide;
    const acts: number = drawn + changes * h + loose;
    const adds: number = steady + drift * w0 + (r > 0 ? (2 * drift * w1) / r : 0);
    const side: number = pull * turn * Math.min(z * (2 + 1.5 * z), 3) +
      turn * ((2 + 3 * z) * r * jumps + (1 + 2 * z) * r * r * out);
    const own: number = thirdAcross + turn * h * third + side;
    const bends: number = turn * leans + (2 * goes * quick + goes * goes * turn) / wide;
    const slow: number = pull * turn * Math.min((h * h) / 2, r > 0 ? 1.21 / (r * r) : Infinity) +
      turn * h * (jumps + r * r * h * out) + adds * Math.min(h, r > 0 ? 0.74 / r : Infinity);
    const wayside: number = pull * turn * Math.min((h * h * h) / 3, r > 0 ? 2 / (r * r * r) : Infinity) +
      turn * h * (jumps * h + out) + adds * gain * h * h;
    return {
      bounds: [
        sizeOf([sizeOf(turning), (turns * turns) / wide, 0]) + (own + nextJerk + bends) * h + adds + loose,
        jumps + (acts + turn * w1) * h + slow,
        out + jumps * h + ((acts + turn * w1) * h * h) / 2 + turn * w0 * h + wayside,
        acts + adds + 2 * r * w1 + r * r * w0,
      ],
      turn, changes, acts, adds, wayside,
      own: sizeOf([own, nextJerk, 0]) + bends,
      third: changes + acts * turn + side,
    };
  };
  let held: Bounds = [sizeOf([sizeOf(turning), (turns * turns) / wide, 0]), 0, 0, drawn];
  let raised: IRaised = raise(held);
  for (let round: number = 0; raised.bounds.some((bound, k) => !(bound <= held[k]!)); ++round) {
    if (round === MOST_ROUNDS || !raised.bounds.every((bound) => bound < Infinity)) return Infinity;
    const [quicker, faster, farther, stronger]: Bounds = raised.bounds;
    held = [
      Math.max(held[0], quicker) * RAISES,
      Math.max(held[1], faster) * RAISES,
      Math.max(held[2], farther) * RAISES,
      Math.max(held[3], stronger) * RAISES,
    ];
    raised = raise(held);
  }
  const [quick, w1, w0, pull]: Bounds = held;
  const { turn, changes, acts, adds, wayside }: IRaised = raised;

  /** How far the line between the free place and the next point can lie off the line at the end. */
  const room: number = wide - w0 - nextOff;
  const lean: number = room > 0 ? (wayside + nextOff) / room : Infinity;
  const widest: number = turn * h + lean;
  const steep: number = Math.max(turn * h, lean);
  const cosine: number = 1 - (steep * steep) / 2;
  if (!(cosine > 1 / 2) || (wide + w0 + nextOff) * widest >= wide) return Infinity;
  const share: number = gain > 0 ? jerk / gain : 1;
  const heavier: number = changes + 2 * r * (acts + turn * w1) + r * r * (w1 + turn * w0);
  const [square, cube]: readonly [number, number] = [h * h, h * h * h];
  const curls: number = quick / wide;
  const stray: number = adds + loose;
  const miss: number = blur +
    pull * jerk * square * (curls * square + lean) +
    heavier * (CENTRE * turn * cube * h + jerk * cube * (curls * square + share * lean)) +
    stray * gain * square * (turn * h * Math.max(share, 1 - share) + share * lean) +
    (jumps * h + out) * share * widest +
    adds * gain * square;
  const load: number = miss + nextOff * (1 + cosine);
  const left: number = cosine * cosine - (2 * load) / wide;
  if (!(left > 0)) return Infinity;
  const both: number = (2 * load) / (cosine + Math.sqrt(left));
  const ends: number = both - nextOff;

  /** Share of the pull that the speed at the end takes per second, as `swingWay` does. */
  const shown: number = gain > jerk ? (fades - gain) / (gain - jerk) : 0;
  const slip: number = blur / h +
    0.36 * pull * curls * cube + 0.3 * heavier * turn * cube + stray * turn * square +
    2.5 * jumps * turn * h + 2.1 * out * turn + 1.75 * adds * h +
    (shown < 0 ? pull * turn * square * Math.abs(fades - gain) : 0) +
    (Math.max(0, shown) / h) * ends +
    ((w1 + (1.5 * w0) / h + turns + quick * h) * both) / wide + nextSlip;

  for (let axis: number = 0; axis < 3; ++axis) {
    paths.places[at + axis] = next[axis]! + wide * unit[axis]!;
    paths.speeds[at + axis] = nextSpeed[axis]! + across[axis]!;
    paths.gains[at + axis] = nextGain[axis]! + turning[axis]! - ((turns * turns) / wide) * unit[axis]!;
  }
  paths.jerks[point] = raised.own;
  paths.noises[point] = sizeOf([adds, loose, 0]);
  paths.ends[point] = ends;
  paths.leaves[point] = slip;
  const [farthest, fastest]: readonly [number, number] = [behind + w0, leaves + w1];
  paths.turns[point] = turn;
  paths.pulls[point] = pull;
  paths.needs[point] = sizeOf(nextGain) + nextJerk * h + loose + 2 * r * fastest + r * r * farthest;
  paths.offs[point] = farthest;
  paths.slips[point] = fastest;
  paths.jumps[point] = Math.abs(dot(slides, unit));
  paths.outs[point] = Math.abs(apart - wide);
  return (
    (cube / 96) * raised.third + 1.15 * stray * square + ends + (4 / 27) * h * slip +
    (isBeside ? 0 : out + (4 / 27) * h * jumps)
  ) * (1 + 4 * SPARE);
}

type Vector = readonly [number, number, number];

/** Greatest `|x'' - p''|`, `|w'|`, `|w|` and `|λ|`. */
type Bounds = readonly [number, number, number, number];

interface IRaised {
  readonly bounds: Bounds;

  /** Radians per second at which the line can turn. */
  readonly turn: number;

  /** Greatest rate of `a`, and its greatest size. */
  readonly changes: number;
  readonly acts: number;

  /** Greatest size of what the law has beside the step, metres per second squared. */
  readonly adds: number;

  /** Greatest size of `w` across the line. */
  readonly wayside: number;

  /** Greatest third rate of the way of the point, and that of `w`. */
  readonly own: number;
  readonly third: number;
}

/** Rounds in which the bounds are raised at most. A time in which they do not hold by then is too long for them. */
const MOST_ROUNDS: number = 40;

/** Factor by which a bound is raised beyond what the others ask for, so that the rounds end. */
const RAISES: number = 1.02;

/**
 * Greatest `∫ K s |s - c| ds / t⁴` for the centre `c` of `K`. By the inequality of Cauchy it is at most the root of
 * `∫ K s² ds ∫ K (s - c)² ds`, whose parts are at most `1 / 12` and `1 / 36` because `K` is at most the time that is left.
 */
const CENTRE: number = 0.0482;

function byAxis(read: (axis: 0 | 1 | 2) => number): Vector {
  return [read(0), read(1), read(2)];
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function sizeOf(a: Vector): number {
  return Math.sqrt(dot(a, a));
}

function minus(a: Vector, b: Vector): Vector {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function times(a: Vector, by: number): Vector {
  return [a[0] * by, a[1] * by, a[2] * by];
}

/** Take what of a vector lies across a unit one. */
function beside(a: Vector, unit: Vector): Vector {
  return minus(a, times(unit, dot(a, unit)));
}
