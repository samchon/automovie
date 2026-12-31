import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IMiss } from "./IMiss";
import { SPARE } from "./SPARE";
import { boundMiss } from "./boundMiss";
import { joinTerms } from "./joinTerms";
import { upperTotal } from "./upperTotal";

/** Number of times that a bound of one step is put into itself, dimensionless. Each one holds, and further ones gain less than a tenth. */
const ROUNDS: number = 8;

/** Bound of half of the second rate of a direction, `√5 / 2`, as a multiple of `|u x q| |q| / |u|³`. */
const TURNS: number = 9 / 8;

/**
 * Bound how far the slip of a step is away from the one that dry friction gives.
 *
 * The true slip obeys `s' = g - c s / |s|`, and a slip of 0 takes any friction up to `c`. Two slips never go away from each other by
 * that, since friction acts more against the greater one along their difference. So only what the step misses of the law adds to
 * the error `E`.
 *
 * Along the step the slip `u` goes evenly from its begin to its end. `d(t)`, the integral of `g - c u / |u|` less the rate of the step, is
 * known but for the turn of the direction between both ends. Without `d` the error `w` obeys `(w² / 2)' <= c |d| |Δ|` for the
 * difference `Δ` of both directions, which is at most 2 and at most `2 E / (2 m - E)` with the least size `m` of `u`.
 *
 * Where a step ends the slip, both slips are no greater than at its begin as long as friction outweighs what draws them, which bounds
 * their difference too.
 *
 * Where forces change `g` and `c` along the step, the law is read at both ends. By how much both may differ for the true slip drives
 * the error in addition.
 *
 * @param draws What the slip gains but for friction, metres per second squared, at the begin.
 * @param rubs What friction takes from it there, metres per second squared.
 * @param idle Slip that counts as none, metres per second. What it is adds to the error.
 * @param before Error at the begin.
 * @param forces Absent, `draws` and `rubs` stay.
 * @returns The greatest error in the step, that at its end, the metres that it gives, and by how much the slip of the step stays above 0 at
 *   least.
 */
export function boundSlip({ first, last, length, draws, rubs, idle, before, forces }: {
  readonly first: readonly number[];
  readonly last: readonly number[];
  readonly length: number;
  readonly draws: readonly number[];
  readonly rubs: number;
  readonly idle: number;
  readonly before: number;
  readonly forces?: {
    /** Both at the end of the step. */
    readonly draws: readonly number[];
    readonly rubs: number;

    /** How the first one changes in between. */
    readonly change: AutoMoviePhysicsInfluencePreparing.IChange;

    /** By how much the friction changes at most for each unit of that. */
    readonly lean: number;

    /** By how much the draw, and the friction, may differ for the true slip, metres per second squared. */
    readonly strays: number;
    readonly slack: number;
  } | undefined;
}): { readonly most: number; readonly last: number; readonly way: number; readonly room: number } {
  const { draws: draws2, rubs: rubs2, change, lean, strays, slack } = forces ??
    { draws, rubs, change: STAYS, lean: 0, strays: 0, slack: 0 };
  const [, slope = Infinity, bend = Infinity]: readonly number[] = change.terms;
  /** How far the draw goes from where it was at the begin. */
  const wanders: number = upperTotal(upperProduct(length, slope), change.rest, change.rest);
  const greatest: number = upperTotal(rubs, upperProduct(lean, wanders), slack);
  const weakest: number = lowerSum(rubs, -upperSum(upperProduct(lean, wanders), slack));
  const drawn: number = upperTotal(upperHypot3(draws[0]!, draws[1]!, draws[2]!), wanders, strays);
  const [begun, ended]: readonly [number, number] = [AutoMovieGeometryVectorsOperations.norm(first), AutoMovieGeometryVectorsOperations.norm(last)];
  if (weakest < 0 || drawn === Infinity) return UNPROVED;
  if (begun <= idle) {
    // Friction holds the slip at 0, and brings any other one there.
    if (drawn > weakest || ended > idle) return UNPROVED;
    const error: number = upperTotal(before, begun, ended);
    const rate: number = lowerSum(weakest, -drawn) * (1 - SPARE);
    return {
      most: error,
      last: upperTotal(Math.max(0, upperSum(before, -Math.max(0, length * rate))), begun, ended),
      // It is gone after some time.
      way: upperSum(upperProduct(before, rate > 0 ? Math.min(length, upperDiv(before, rate)) : length), upperProduct(length, upperSum(begun, ended))),
      room: 0,
    };
  }
  // A slip that turns back has come to 0. What the step leaves of it then counts as error.
  const stops: boolean = ended <= idle || AutoMovieGeometryVectorsOperations.dot(first, last) <= 0;
  const aim: readonly number[] = stops ? [0, 0, 0] : last;
  const from: readonly number[] = first.map((one) => one / begun);
  const to: readonly number[] = stops ? from : last.map((one) => one / ended);

  const rate: readonly number[] = aim.map((one, axis) => (one - first[axis]!) / length);
  const speed: number = upperHypot3(rate[0]!, rate[1]!, rate[2]!);
  const [x, y, z]: readonly number[] = AutoMovieGeometryVectorsOperations.cross([first[0]!, first[1]!, first[2]!], [rate[0]!, rate[1]!, rate[2]!]);
  const across: number = stops ? 0 : upperSum(upperHypot3(x!, y!, z!), upperProduct(SPARE, upperProduct(begun, speed)));
  // The line to the end comes nearest to 0 at an end, or where it stands across the way there.
  const isInside: boolean = !stops && AutoMovieGeometryVectorsOperations.dot(first, rate) < 0 && AutoMovieGeometryVectorsOperations.dot(last, rate) > 0;
  const least: number = stops ? 0 : (isInside ? AutoMovieGeometryVectorsOperations.norm([x!, y!, z!]) / AutoMovieGeometryVectorsOperations.norm(rate) : Math.min(begun, ended)) * (1 - 4 * SPARE);
  const turning: number = stops ? 0 : upperDiv(across, least * least * (1 - SPARE));
  const bending: number = stops ? 0 : upperProduct(TURNS, upperProduct(turning, upperDiv(speed, least)));
  // A direction between both ends is no farther from their line than both are apart.
  const apart: number = upperHypot3(to[0]! - from[0]!, to[1]! - from[1]!, to[2]! - from[2]!);
  const isShort: boolean = Math.min((bending * length * length) / 4, (turning * length) / 2) <= apart;
  // Friction is its size times its direction. Where the direction has no useful rate, both are laid on their lines, whose product
  // leaves its own line by a quarter of what both change.
  const friction: readonly number[] = isShort
    ? joinTerms([1, turning, bending], [greatest, upperProduct(lean, slope), upperProduct(lean, bend)])
    : [greatest, upperProduct(lean, slope), upperProduct(lean, bend)];
  const loose: number = isShort ? 0 : upperSum(upperProduct(greatest, apart) / 2, upperProduct(Math.abs(rubs2 - rubs), apart) / 8);
  const missed: IMiss = boundMiss({
    length,
    gained: aim.map((one, axis) => one - first[axis]!),
    begins: draws.map((one, axis) => one - rubs * from[axis]!),
    ends: draws2.map((one, axis) => one - rubs2 * to[axis]!),
    change: {
      terms: [greatest, upperSum(slope, friction[1]!), upperSum(bend, friction[2]!)],
      rest: upperTotal(loose, change.rest, upperProduct(lean, change.rest)),
    },
    blur: upperProduct(SPARE, upperTotal(begun, ended, upperProduct(length, drawn), upperProduct(length, greatest))),
  });
  const feeds: number = 2 * upperProduct(upperProduct(length, greatest), missed.most);
  const driven: number = upperProduct(length, upperSum(strays, slack));
  const grow = (difference: number): number =>
    upperSum(Math.sqrt(upperSum(upperProduct(before, before), upperProduct(feeds, difference))) * (1 + SPARE), driven);
  let grown: number = grow(2);
  for (let round: number = 0; round < ROUNDS; ++round) {
    const error: number = upperSum(grown, missed.most);
    const left: number = lowerSum(2 * least, -error);
    if (left <= 0) break;
    grown = Math.min(grown, grow(Math.min(2, upperDiv(2 * error, left))));
  }
  const [most, final]: readonly [number, number] = [upperTotal(grown, missed.most, stops ? ended : 0), upperTotal(grown, missed.last, stops ? ended : 0)];
  if (drawn > weakest) return { most, last: final, way: upperProduct(length, most), room: least };
  // Friction outweighs what draws the slip, so no slip gets greater, and one that is slow is gone by the end.
  const taken: number = Math.max(0, length * lowerSum(weakest, -drawn) * (1 - SPARE));
  const bounded: number = Math.min(most, upperTotal(begun, begun, ended, before));
  return {
    most: bounded,
    last: Math.min(final, upperSum(Math.max(0, upperTotal(begun, before, -taken)), ended)),
    way: upperProduct(length, bounded),
    room: least,
  };
}

/** The draw is the same all the way. */
const STAYS: AutoMoviePhysicsInfluencePreparing.IChange = { terms: [0, 0, 0], rest: 0 };

/** Nothing is known of the error. */
const UNPROVED: ReturnType<typeof boundSlip> = { most: Infinity, last: Infinity, way: Infinity, room: 0 };
