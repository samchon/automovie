import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightDrive } from "./IFlightDrive";
import type { IFlightWay } from "./IFlightWay";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { boundedChange } from "./boundedChange";
import { growTurn } from "./growTurn";
import { upperTotal } from "./upperTotal";

/**
 * Read what drives a ball along a movement between two seconds, and bound how that changes.
 *
 * The movement is a parabola with an even change of its turning, whose end may be eased by a shift. The speed is then a parabola too,
 * and by how much the one in the middle leaves the mean of both ends tells the third order of the way.
 *
 * @param given Of a ball whose centre of mass is its root.
 * @param inertia Its one moment of inertia, above 0.
 * @param outside What acts beside the weight, or `null`.
 * @returns `null` where an influence gives no bound or a push interrupts the movement.
 */
export function driveBall(
  { mass, gravity }: Pick<IFlightCase, "mass" | "gravity">,
  inertia: number,
  outside: IFlightCase["outside"],
  way: Pick<IFlightWay, "read" | "pace">,
  from: number,
  to: number,
): IFlightDrive | null {
  const weight: readonly number[] = [gravity.x, gravity.y, gravity.z];
  const heavy: number = upperHypot3(gravity.x, gravity.y, gravity.z);
  if (!outside)
    return {
      pulls: [weight, weight],
      twists: [NONE, NONE],
      pulling: { terms: [heavy, 0, 0], rest: 0 },
      twisting: { terms: NONE, rest: 0 },
      vary: () => ({ pull: 0, twist: 0 }),
    };
  const { jumps } = outside;
  const { changes, varies } = outside.enclosure ?? outside;
  if (!changes || !varies || !way.pace) return null;
  const cuts = new Set<number>();
  for (const knots of [jumps, changes.knots, varies.knots]) {
    let low = 0, high = knots.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (knots[mid]! <= from) low = mid + 1;
      else high = mid;
    }
    for (; low < knots.length && knots[low]! < to; ++low) cuts.add(knots[low]!);
  }
  if (cuts.size) {
    if (outside.pushes.some(({ second }) => second > from && second < to)) return null;
    // A contact window can cross a change of force even when the stored step
    // ends there. On each piece bound the departure from the first value by
    // the jump to its own start plus the change within that piece.
    const pieces: IFlightDrive[] = [];
    let pull = 0, twist = 0, size = 0, spin = 0;
    for (const end of [...cuts].sort((a, b) => a - b).concat(to)) {
      const piece = driveBall({ mass, gravity }, inertia, outside, way, from, end);
      if (!piece) return null;
      pieces.push(piece);
      const first = pieces[0]!;
      const change = (a: readonly number[], b: readonly number[], bound: AutoMoviePhysicsInfluencePreparing.IChange) =>
        upperTotal(upperHypot3(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!),
          upperProduct(upperSum(end, -from), bound.terms[1]!), 2 * bound.rest);
      pull = Math.max(pull, change(first.pulls[0], piece.pulls[0], piece.pulling));
      twist = Math.max(twist, change(first.twists[0], piece.twists[0], piece.twisting));
      size = Math.max(size, piece.pulling.terms[0]!);
      spin = Math.max(spin, upperSum(piece.twisting.terms[0]!, piece.twisting.rest));
      from = end;
    }
    const first = pieces[0]!, last = pieces[pieces.length - 1]!;
    return {
      pulls: [first.pulls[0], last.pulls[1]],
      twists: [first.twists[0], last.twists[1]],
      pulling: { terms: [size, 0, 0], rest: pull },
      twisting: { terms: [spin, 0, 0], rest: twist },
      vary: (apart) => {
        let pull = 0, twist = 0;
        for (const piece of pieces) {
          const by = piece.vary(apart);
          pull = Math.max(pull, by.pull);
          twist = Math.max(twist, by.twist);
        }
        return { pull, twist };
      },
    };
  }

  // The law of a knot belongs to what lies behind it.
  const last: number = Math.max(from, AutoMovieGeometryMath.adjacentFloat64(to, false));
  const read = (second: number, side: "left" | "right"): Float64Array => {
    const state: Float64Array = new Float64Array(STATE);
    way.read(second, state, side);
    return state;
  };
  const [begin, middle, end]: readonly Float64Array[] = [
    read(from, "right"), read(from + (last - from) / 2, "right"), read(last, "left"),
  ];
  const pace: AutoMoviePhysicsInfluencePreparing.IPace = way.pace(from, to);
  const length: number = last - from;
  const [x, y, z]: readonly number[] = [7, 8, 9].map((axis) => middle![axis]! - (begin![axis]! + end![axis]!) / 2);
  // Of the way `b t³` the speed in the middle is `3 b h² / 4` beside the mean.
  const eased: number = length > 0
    ? upperDiv(
      upperProduct(4 / 3, upperSum(upperHypot3(x!, y!, z!), upperProduct(SPARE, pace.speed))) * (1 + SPARE),
      length * length * (1 - SPARE),
    )
    : 0;
  const { force, moment }: AutoMoviePhysicsInfluencePreparing.IWrenchChange = changes.read(from, last, begin!, end!, {
    place: [pace.speed, pace.acceleration / 2, eased, 0],
    turn: growTurn(pace).slice(1),
  });
  if (force.rest === Infinity || moment.rest === Infinity) return null;
  const over = (
    { terms, rest }: AutoMoviePhysicsInfluencePreparing.IChange,
    by: number,
  ): AutoMoviePhysicsInfluencePreparing.IChange => ({
    terms: [0, 1, 2].map((order) => upperDiv(terms[order] ?? Infinity, by)),
    rest: upperDiv(rest, by),
  });
  const pulling: AutoMoviePhysicsInfluencePreparing.IChange = over(boundedChange(force), mass);
  const wrench = (state: Float64Array, second: number): readonly [readonly number[], readonly number[]] => {
    const acts: Float64Array = new Float64Array(6);
    outside.read(second, state, acts);
    return [
      weight.map((one, axis) => one + acts[axis]! / mass),
      [3, 4, 5].map((axis) => acts[axis]! / inertia),
    ];
  };
  const [first, second] = [wrench(begin!, from), wrench(end!, last)];
  return {
    pulls: [first[0], second[0]],
    twists: [first[1], second[1]],
    pulling: { terms: [upperTotal(heavy, pulling.terms[0]!, pulling.rest), pulling.terms[1]!, pulling.terms[2]!], rest: pulling.rest },
    twisting: over(boundedChange(moment), inertia),
    vary: (apart) => {
      const by: AutoMoviePhysicsInfluencePreparing.IVariation = varies.read(from, to, begin!, pace, apart);
      return { pull: upperDiv(by.force, mass), twist: upperDiv(by.moment, inertia) };
    },
  };
}

/** Nothing about any axis. */
const NONE: readonly [number, number, number] = [0, 0, 0];
