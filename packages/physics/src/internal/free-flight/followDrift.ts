import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IDrift } from "./IDrift";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import type { IMiss } from "./IMiss";
import type { IShapeBound } from "./IShapeBound";
import { SHORTEST } from "./SHORTEST";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { boundMiss } from "./boundMiss";
import { boundRoot } from "./boundRoot";
import { boundShape } from "./boundShape";
import { boundSpinChange } from "./boundSpinChange";
import { boundedChange } from "./boundedChange";
import { encloseDrift } from "./encloseDrift";
import { growTurn } from "./growTurn";
import { joinTerms } from "./joinTerms";
import { readSpin } from "./readSpin";
import { turnBack } from "./turnBack";
import { upperTotal } from "./upperTotal";
import { writeRoot } from "./writeRoot";

/**
 * Follow what a true flight is away from a given one over a part of a step without a knot inside.
 *
 * The forces are read at both ends, and `changes` tells by how much they leave the line in between. The turning is looked at from
 * axes that go with the sway, in which the arc changes it evenly.
 *
 * @param gap What both are apart at the begin.
 * @param part Share of the original interval still being bounded.
 * @returns What they are apart at the end, and the greatest way between both roots over the part. `null` where a bound is missing or
 *   none holds.
 */
export function followDrift(
  { body, mass, gravity, sway = NONE }: Pick<IFlightCase, "body" | "mass" | "gravity" | "sway">,
  outside: Pick<AutoMoviePhysicsInfluencePreparing.IReader, "read" | "changes" | "varies" | "enclosure">,
  way: IFlightWay,
  from: number,
  to: number,
  gap: IDrift,
  part: number = 1,
): ReturnType<typeof encloseDrift> {
  const { changes, varies } = outside.enclosure ?? outside;
  const shape: IShapeBound | null = boundShape(body, from, to);
  if (!changes || !varies || !way.pace || !shape) return null;
  const length: number = upperSum(to, -from);
  // The law of a knot belongs to what lies behind it.
  const last: number = Math.max(from, AutoMovieGeometryMath.adjacentFloat64(to, false));
  const pace: AutoMoviePhysicsInfluencePreparing.IPace = way.pace(from, to);
  const [first, second]: [Float64Array, Float64Array] = [new Float64Array(STATE), new Float64Array(STATE)];
  way.read(from, first, "right");
  way.read(last, second, "left");
  const [root, later]: [Float64Array, Float64Array] = [writeRoot(body, from, first, 1), writeRoot(body, last, second, 1)];
  const [pulled, pulls]: [Float64Array, Float64Array] = [new Float64Array(6), new Float64Array(6)];
  outside.read(from, root, pulled);
  outside.read(last, later, pulls);

  // The centre runs a parabola, and the root goes around it at the lever.
  const rotation: ReturnType<typeof growTurn> = growTurn(pace);
  const lever: readonly number[] = joinTerms(rotation, [...shape.centre, 0]);
  const change = changes.read(from, last, root, later, {
    place: [upperSum(pace.speed, lever[1]!), upperSum(pace.acceleration / 2, lever[2]!), lever[3]!, lever[4]!],
    turn: rotation.slice(1),
  });
  const force = boundedChange(change.force);

  const speeds = (acts: Float64Array): readonly number[] =>
    [gravity.x, gravity.y, gravity.z].map((one, axis) => one + acts[axis]! / mass);
  const off: IMiss = boundMiss({
    length,
    gained: [7, 8, 9].map((axis) => second[axis]! - first[axis]!),
    begins: speeds(pulled),
    ends: speeds(pulls),
    change: { terms: force.terms.map((one) => (one / mass) * (1 + SPARE)), rest: (force.rest / mass) * (1 + SPARE) },
    blur: upperProduct(SPARE, upperTotal(size(first, 7), size(second, 7))),
  });

  const [begins, ends]: readonly ReturnType<typeof readSpin>[] = [
    readSpin(body, shape, from, first, root, pulled),
    readSpin(body, shape, last, second, later, pulls),
  ];
  const { change: spinning, moment }: ReturnType<typeof boundSpinChange> = boundSpinChange(
    { force, moment: boundedChange(change.moment) },
    shape,
    rotation,
    lever,
    upperHypot3(sway[0], sway[1], sway[2]),
  );
  const seconds: number = last - from;
  const inner = (state: Float64Array): readonly number[] => sway.map((one, axis) => state[10 + axis]! - one);
  const [began, gone]: readonly (readonly number[])[] = [inner(first), turnBack(sway, seconds, inner(second))];
  const spun: IMiss = boundMiss({
    length,
    gained: gone!.map((one, axis) => one - began![axis]!),
    begins: begins!.spin,
    ends: turnBack(sway, seconds, ends!.spin),
    change: spinning,
    blur: upperTotal(
      upperProduct(length, Math.max(begins!.blur, ends!.blur)),
      upperProduct(2 * SPARE, upperTotal(size(first, 10), size(second, 10), size(sway, 0), size(sway, 0))),
    ),
  });
  const moved: AutoMoviePhysicsInfluencePreparing.IPace = boundRoot(body, pace, from, to);
  // Shorten a variation query before splitting the arc. The two halves of the
  // residual of a mean acceleration can cancel at the end of the whole arc.
  type Variation = AutoMoviePhysicsInfluencePreparing.IVariation;
  const vary = (
    a: number, b: number, state: Float64Array, apart: AutoMoviePhysicsInfluencePreparing.IApart, share: number,
  ): Variation => {
    const by = varies.read(a, b, state, moved, apart);
    if ((by.force < Infinity && by.moment < Infinity) || share <= SHORTEST) return by;
    const mid = a + (b - a) / 2;
    if (mid <= a || mid >= b) return by;
    const left = vary(a, mid, state, apart, share / 2);
    if (left.force === Infinity || left.moment === Infinity) return by;
    const own = new Float64Array(STATE);
    way.read(mid, own, "right");
    const right = vary(mid, b, writeRoot(body, mid, own, 1), apart, share / 2);
    if (right.force === Infinity || right.moment === Infinity) return by;
    return {
      force: Math.max(left.force, right.force),
      moment: Math.max(left.moment, right.moment),
      driving: {
        force: Math.max(left.driving.force, right.driving.force),
        moment: Math.max(left.driving.moment, right.driving.moment),
      },
    };
  };
  return encloseDrift({
    length,
    mass,
    shape,
    pace,
    astray: boundStray(way, sway, from, to),
    pulled: upperSum(force.terms[0] ?? Infinity, force.rest),
    moment,
    off,
    spun,
    vary: (apart) => vary(from, to, root, apart, part),
  }, gap);
}

/**
 * Bound the turn by which the attitude of an arc leaves the turning that it states, between two of its seconds.
 *
 * Its attitude turns by a vector that changes its direction with the turning. After `t` seconds the rate of that is off by at most
 * `t² |w x k| / 4` for the turning `w` at the begin and its change `k`, both seen from axes that go with the sway, and `|w x k|` is
 * `|w x u| / h` with the turning `u` after `h` seconds.
 */
function boundStray(
  { start, end, read }: IFlightWay,
  sway: readonly [number, number, number],
  from: number,
  to: number,
): number {
  const [first, last]: [Float64Array, Float64Array] = [new Float64Array(STATE), new Float64Array(STATE)];
  read(start, first);
  read(end, last);
  const [a, b, c]: readonly number[] = sway.map((one, axis) => first[10 + axis]! - one);
  const [x, y, z]: readonly [number, number, number] = turnBack(sway, end - start, sway.map((one, axis) => last[10 + axis]! - one));
  const sizes: number = upperTotal(size(first, 10), size(last, 10), size(sway, 0), size(sway, 0));
  // Of two turnings along one line only the rounding of their difference is left.
  const across: number = upperSum(
    upperHypot3(b! * z - c! * y, c! * x - a! * z, a! * y - b! * x),
    upperProduct(upperProduct(2 * SPARE, sizes), upperHypot3(a!, b!, c!)),
  );
  const [since, seconds]: [number, number] = [upperSum(to, -start), upperSum(to, -from)];
  return ((seconds * since * since * across) / (4 * (end - start))) * (1 + SPARE);
}

/** Length of three numbers, rounded up. */
function size(one: ArrayLike<number>, at: number): number {
  return upperHypot3(one[at]!, one[at + 1]!, one[at + 2]!);
}

/** The axis of the turning stays. */
const NONE: readonly [number, number, number] = [0, 0, 0];
