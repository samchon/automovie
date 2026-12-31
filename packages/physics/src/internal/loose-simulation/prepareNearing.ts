import { AutoMovieGeometryMath } from "@automovie/geometry";

import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import { STATE } from "../free-flight/STATE";
import { placeMove } from "../free-flight/placeMove";
import type { IFrameBound } from "../influence/IFrameBound";
import { boundMove } from "../influence/boundMove";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { readMover } from "./readMover";
import { readSpeed } from "./readSpeed";
import { upperLooseTravel } from "./upperLooseTravel";

/** Greatest value of `u (1 - u)²` between 0 and 1: how much a speed at one end moves a place on a cubic. */
const BOW: number = upperDiv(4, 27);

/**
 * Prepare a bound of how much nearer anything loose can come to any solid within a step.
 *
 * Two surfaces come nearer by no more than both go from where they were at the begin. So a pair whose gap there is
 * greater than this bound does not meet at any second of the step.
 *
 * On the cubic between two states a place is never farther from its begin than the whole way and 4/27 of what the
 * speeds at both ends would give. An attitude turns a lever by no more than twice the way of its quaternion, wherever
 * that cubic is brought back to length one. What leads is bounded by its own curves between their knots.
 *
 * @param items Points from the first one up to the last one, and whether the rigid bodies count with them.
 * @param surfaces Optional output for listed pairs. Rigid excursions relative to centre travel, then full led motions by mover.
 * @returns The bound in metres, rounded up, for the places, speeds and rigid bodies at the end. Without the speeds of
 *   the points, each counts as if it ended with the mean speed of its way.
 */
export function prepareNearing(
  one: ILooseCase,
  from: Pick<ILooseState, "places" | "speeds" | "rigids">,
  start: number,
  end: number,
  items: { readonly first: number; readonly last: number; readonly rigids: boolean },
  surfaces?: Float64Array,
): (to: IReached) => number {
  const { solids, carriers, movers, rigids, links, work } = one;
  const { first, last } = items;
  const isMoved: boolean = items.rigids && rigids.length > 0;
  const seconds: number = upperSum(end, -start);
  const bow: number = upperProduct(BOW, seconds);

  work?.debit("operations", last - first + rigids.length + solids.length);
  // Any place serves as the middle, so 0 does where the sum overflowed.
  const middle: readonly number[] = [0, 1, 2].map((axis) => {
    let sum: number = 0;
    for (let point: number = first; point < last; ++point) sum += from.places[3 * point + axis]!;
    if (isMoved) for (const number of rigids.keys()) sum += from.rigids[STATE * number + axis]!;
    return AutoMovieGeometryMath.overflowsBinary64(sum) ? 0 : sum / Math.max(1, last - first + (isMoved ? rigids.length : 0));
  });
  const center: Float64Array = Float64Array.from(middle);
  /** Metres of the farthest point, and of the farthest place of a rigid body, from the middle. */
  let [spread, breadth]: [number, number] = [0, 0];
  for (let point: number = first; point < last; ++point)
    spread = Math.max(spread, upperLooseTravel(from.places, 3 * point, center, 0));
  const levers: readonly number[] = rigids.map((_, number) => upperLooseTravel(from.rigids, STATE * number, center, 0));
  if (isMoved)
    for (const [number, { reach }] of rigids.entries())
      breadth = Math.max(breadth, upperSum(levers[number]!, reach));

  /** Metres of the farthest place that each mover carries from its origin. */
  const carried: Map<number, number> = new Map();
  /** Metres that something inside each rigid body goes in its axes. */
  const inner: Float64Array = Float64Array.from(rigids, ({ shape }) => {
    if (shape.firm) return 0;
    if (!shape.boundCentre) return shape.stands(start, end) ? 0 : Infinity;
    const marks: readonly number[] = markStep(shape.seconds ?? []);
    let sum: number = 0;
    for (let k: number = 1; k < marks.length; ++k)
      sum = upperSum(
        sum,
        upperProduct(upperSum(marks[k]!, -marks[k - 1]!), shape.boundCentre(marks[k - 1]!, marks[k]!).speed),
      );
    return sum;
  });
  const slips: Float64Array = new Float64Array(rigids.length);
  const bears: Uint8Array = new Uint8Array(rigids.length);
  let shifted: Map<number, number> | undefined;
  for (const [solid, { rigid, shift }] of solids.entries()) {
    if (!links || links.links[solid]!.solids.length === 0) continue;
    const far: number = reachOf(solid);
    if (rigid < 0) {
      const mover: number = carriers[solid]!;
      carried.set(mover, Math.max(carried.get(mover) ?? 0, far));
      continue;
    }
    bears[rigid] = 1;
    if (shift >= 0) {
      shifted ??= new Map();
      shifted.set(shift, Math.max(shifted.get(shift) ?? 0, far));
    }
  }
  if (shifted)
    for (const [shift, far] of shifted) {
      const { rigid, move } = one.shifts[shift]!;
      slips[rigid] = Math.max(slips[rigid]!, slideMove(move, far));
    }
  /** Greatest way of a led surface near the points and near the rigid bodies. */
  let [besidePoints, besideRigids]: [number, number] = [0, 0];
  for (const [mover, far] of carried) {
    const way: (metres: number) => number = leadWay(mover, far);
    besidePoints = Math.max(besidePoints, way(spread));
    const led: number = way(breadth);
    besideRigids = Math.max(besideRigids, led);
    if (surfaces) surfaces[rigids.length + mover] = led;
  }

  return (to) => {
    if (carried.size === 0 && !bears.includes(1)) return 0;
    work?.debit("operations", last - first + rigids.length);
    let goes: number = 0;
    for (let point: number = first; point < last; ++point) {
      const at: number = 3 * point;
      const way: number = upperLooseTravel(from.places, at, to.places, at);
      const begun: number = upperProduct(bow, sizeOf(from.speeds, at));
      const ended: number = to.speeds ? upperProduct(bow, sizeOf(to.speeds, at)) : upperProduct(BOW, way);
      goes = Math.max(goes, upperSum(way, upperSum(begun, ended)));
    }
    let farthest: number = 0;
    let [points, bodies]: [number, number] = [besidePoints, besideRigids];
    for (const [number, { reach }] of rigids.entries()) {
      const flight: number | undefined = to.flown?.[number];
      if (flight !== undefined) {
        // The flight follows the mass centre and attitude. A prescribed
        // link can sweep a surface even with both of those fixed.
        const flown: number = upperSum(flight, upperSum(inner[number]!, slips[number]!));
        if (surfaces) surfaces[number] = flown;
        if (isMoved) farthest = Math.max(farthest, flown);
        if (!bears[number]) continue;
        points = Math.max(points, flown);
        if (rigids.length > 1) bodies = Math.max(bodies, flown);
        continue;
      }
      const at: number = STATE * number;
      const slide: number = upperSum(
        upperSum(upperLooseTravel(from.rigids, at, to.rigids, at), upperSum(inner[number]!, slips[number]!)),
        bend(from.rigids, to.rigids, at + 7),
      );
      const spin: number = upperSum(2 * turnOf(from.rigids, to.rigids, at + 3), bend(from.rigids, to.rigids, at + 10));
      if (surfaces) surfaces[number] = upperSum(upperSum(inner[number], slips[number]), upperProduct(spin, reach));
      /** Way of its surface within some metres of the middle. */
      const near = (metres: number): number =>
        upperSum(slide, upperProduct(spin, Math.min(reach, upperSum(levers[number]!, metres))));
      if (isMoved) farthest = Math.max(farthest, near(Infinity));
      if (!bears[number]) continue;
      points = Math.max(points, near(spread));
      // A single body does not meet itself.
      if (rigids.length > 1) bodies = Math.max(bodies, near(breadth));
    }
    return Math.max(
      last > first ? upperSum(goes, points) : 0,
      isMoved && (carried.size > 0 || rigids.length > 1) ? upperSum(farthest, bodies) : 0,
    );
  };

  /** Both ends of the step with the knots between them. */
  function markStep(knots: readonly number[]): readonly number[] {
    return [...new Set([start, ...knots.filter((second) => second > start && second < end), end])].sort((a, b) => a - b);
  }

  /** Metres of the farthest place of a solid from the origin of its link. */
  function reachOf(solid: number): number {
    const at: number = 4 * solid;
    const { balls, faults } = links!;
    return faults[solid] === null
      ? upperSum(upperHypot3(balls[at]!, balls[at + 1]!, balls[at + 2]!), balls[at + 3]!)
      : Infinity;
  }

  /** What the speeds at both ends of a step add to a way. A step of first order has the last one all along. */
  function bend(before: Float64Array, after: Float64Array, at: number): number {
    const ended: number = sizeOf(after, at);
    return upperProduct(bow, upperSum(Math.max(sizeOf(before, at), ended), ended));
  }

  /** Bound how far a movement takes what lies within some metres of its origin. */
  function slideMove(move: ILooseCase["shifts"][number]["move"], far: number): number {
    let sum: number = 0;
    for (const { bound, length, jump } of cutMove(move, far))
      sum = upperSum(upperSum(sum, jump), slideBound(bound, length, far));
    return sum;
  }

  /** Rates bound each open piece. Include both sides of every interior cut, even within one clock tolerance. */
  function cutMove(
    move: ILooseCase["shifts"][number]["move"],
    far: number,
  ): readonly { readonly bound: IFrameBound; readonly length: number; readonly jump: number }[] {
    const marks: readonly number[] = markStep(listFrameSeconds(move, start, end));
    const release = marks.length > 2 ? work?.reserve(14 * Float64Array.BYTES_PER_ELEMENT) : undefined;
    try {
      const left = marks.length > 2 ? new Float64Array(14) : undefined;
      const right = left?.subarray(7);
      return marks.slice(1).map((mark, index) => {
        const begin = marks[index]!;
        let jump = 0;
        if (index && left && right) {
          work?.debit("operations", 2);
          placeMove(move, begin, left, 0, "left");
          placeMove(move, begin, right, 0, "right");
          const spin = turnOf(left, right, 3);
          const turn = spin === 0 ? 0 : upperProduct(upperSum(2 * spin, 8 * SPARE), far);
          const travel = upperSum(upperLooseTravel(left, 0, right, 0), turn);
          jump = travel < Infinity ? travel : Infinity;
        }
        work?.debit("operations");
        return { bound: boundMove(move, begin, mark), length: upperSum(mark, -begin), jump };
      });
    } finally {
      release?.();
    }
  }

  /** Bound how far something led takes its surface, by how far from the middle that matters. */
  function leadWay(mover: number, far: number): (metres: number) => number {
    const frame: Float64Array = readMover(movers[mover]!, null, start, "right");
    const lever: number = upperProduct(upperLooseTravel(frame, 0, center, 0), 1 + SPARE);
    let [whole, slide, turn]: [number, number, number] = [0, 0, 0];
    for (const [index, { bound, length, jump }] of cutMove(movers[mover]!.move, far).entries()) {
      whole = upperSum(upperSum(whole, jump), slideBound(bound, length, far));
      let own: number = slideBound(bound, length, lever);
      if (index === 0) {
        // What the middle does at the begin says more than the sum of both speeds, as beside the axis of a wheel.
        const { speed, turning, acceleration, twist } = bound;
        const [x, y, z] = readSpeed(frame, center);
        const blur: number = upperProduct(8 * SPARE, upperSum(speed, upperProduct(turning, lever)));
        const rate: number = upperSum(
          acceleration,
          upperProduct(upperSum(twist, upperProduct(turning, turning)), lever),
        );
        const pace: number = upperSum(
          upperSum(upperHypot3(x, y, z), blur),
          upperProduct(length / 2, rate),
        );
        own = Math.min(own, upperSum(upperProduct(length, pace), blurOf(bound, lever)));
      }
      slide = upperSum(upperSum(slide, jump), own);
      turn = upperSum(turn, upperProduct(length, bound.turning));
    }
    return (metres) => Math.min(whole, upperSum(slide, upperProduct(turn, metres)));
  }
}

/** What a step came to. */
interface IReached extends Pick<ILooseState, "places" | "rigids"> {
  /** Speeds of the points, or `null` where they are not known yet. */
  readonly speeds: Float64Array | null;

  /** Surface travel from centre motion, rotation and their errors, before internal movement, metres. */
  readonly flown?: readonly number[];
}

/** Bound how far a frame takes a place at some metres from its origin in a time without a knot. */
function slideBound(bound: IFrameBound, length: number, lever: number): number {
  return upperSum(
    upperProduct(length, upperSum(bound.speed, upperProduct(bound.turning, lever))),
    blurOf(bound, bound.turning === 0 ? 0 : lever),
  );
}

/** What rounding adds to a place at some metres from the origin of a frame. */
function blurOf({ reach }: IFrameBound, lever: number): number {
  return upperProduct(8 * SPARE, upperSum(reach, lever));
}

/** Size of three numbers of a list. */
function sizeOf(values: Float64Array, at: number): number {
  return upperHypot3(values[at]!, values[at + 1]!, values[at + 2]!);
}

/** Distance of two unit quaternions. Both signs of one are the same attitude. */
function turnOf(before: Float64Array, after: Float64Array, at: number): number {
  const sizes: readonly number[] = [1, -1].map((sign) => {
    const [x, y, z, w]: readonly number[] = [0, 1, 2, 3].map((k) => {
      const a = sign * after[at + k]!, b = before[at + k]!;
      return a >= b ? upperSum(a, -b) : upperSum(b, -a);
    });
    return upperHypot3(upperHypot3(x!, y!, z!), w!, 0);
  });
  return Math.min(sizes[0]!, sizes[1]!);
}
