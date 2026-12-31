import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import { FRAME_RATES } from "../influence/FRAME_RATES";
import type { IFrameRates } from "../influence/IFrameRates";
import type { ILengthRates } from "../influence/ILengthRates";
import type { IRates } from "../influence/IRates";
import { addRates } from "../influence/addRates";
import { composeRates } from "../influence/composeRates";
import { coverRates } from "../influence/coverRates";
import { missOfRates } from "../influence/missOfRates";
import { multiplyRates } from "../influence/multiplyRates";
import { partTurnRates } from "../influence/partTurnRates";
import { powerRates } from "../influence/powerRates";
import { rangeBetween } from "../influence/rangeBetween";
import { scaleRates } from "../influence/scaleRates";
import { sizeTimes } from "../influence/sizeTimes";
import { stillRates } from "../influence/stillRates";
import type { ILagCourse } from "./ILagCourse";
import type { ILagMiss } from "./ILagMiss";
import type { ILagNoise } from "./ILagNoise";
import type { ILagPaths } from "./ILagPaths";
import type { ILagSum } from "./ILagSum";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseState } from "./ILooseState";
import { boundLagPoint } from "./boundLagPoint";
import { boundLagWay } from "./boundLagWay";
import { carryLagError } from "./carryLagError";
import type { hangThirds } from "./hangThirds";
import { measurePair } from "./measurePair";
import { missOfSpeed } from "./missOfSpeed";
import { prepareLagPull } from "./prepareLagPull";
import { readLagAnswers } from "./readLagAnswers";

/**
 * Prepare how far a step of the lag can leave its law anywhere between its ends.
 *
 * Where a point would hang is the place of what holds it, and the line from there to the point at rest, turned with the link and
 * then by a share of the least turn toward the pull. All of these are products and sums of known movements, so the fourth rate of
 * that place follows from theirs. It is bounded once for all points of a part, and each point then costs a few numbers.
 *
 * A step may be solved in parts, all of them on the cubic of its four readings. Each part has its own bound, because the distances
 * between points leave the law by a power of its length. Where a rest shape changes, a distance does too, and nothing bounds that.
 * What brings points out of solids is met behind that and is not in it.
 *
 * @returns The bound for a step within which nothing that is read has a knot and no rest shape begins or ends to change, metres.
 *   It is `Infinity` where nothing bounds a point. The four readings are those of the step, `begun` and `ended` the rest places at
 *   its ends, and `isBeside` tells whether solids are met.
 */
export function prepareLagBound(
  one: ILooseCase,
  { links, points, movers }: ILooseLag,
): (
  start: number,
  end: number,
  hung: ReturnType<typeof hangThirds>,
  begun: Float64Array,
  ended: Float64Array,
  isBeside: boolean,
) => ILagMiss {
  const single = (): Float64Array => new Float64Array(one.masses.length);
  const paths: ILagPaths = {
    places: new Float64Array(3 * one.masses.length),
    speeds: new Float64Array(3 * one.masses.length),
    gains: new Float64Array(3 * one.masses.length),
    jerks: single(),
    noises: single(),
    ends: single(),
    leaves: single(),
    turns: single(),
    pulls: single(),
    needs: single(),
    offs: single(),
    slips: single(),
    jumps: single(),
    outs: single(),
  };
  const pullOf: ReturnType<typeof prepareLagPull> = prepareLagPull(one);
  const beside: readonly IAutoMovieVector3[] = links.map(({ root: [x, y, z] }) => ({ x: x!, y: y!, z: z! }));
  const numbered: readonly INumbered[] = points.map((point, number) => ({ point, number }));
  const parts: readonly ILagPart[] = one.matters.map((_, matter) => {
    const own: readonly INumbered[] = numbered.filter(({ point }) => one.owners[point.point] === matter);
    const swings: readonly ILooseLag.IPoint[] = own.map(({ point }) => point).filter(({ way }) => way > 0);
    const seats: Map<number, number> = new Map();
    for (const { point, mover, at: { x, y, z } } of one.ties)
      if (one.owners[point] === matter) seats.set(mover, Math.max(seats.get(mover) ?? 0, upperHypot3(x, y, z)));
    const firms: readonly number[] = swings.map(({ way, firm }) => way * firm);
    return {
      matter,
      own,
      swings,
      seats,
      ties: one.ties.flatMap(({ point }) => (one.owners[point] === matter ? [point] : [])),
      hasChains: own.some(({ point: { point, parent } }) => point !== parent),
      carriers: [...new Set(own.flatMap(({ point: { carriers } }) => carriers.map(({ link }) => link)))],
      firm: [Math.min(...firms), Math.max(...firms)],
    };
  });
  /** The sizes of the last rest shape. Most requests have one alone. */
  let known: { readonly base: Float64Array; readonly sizes: readonly IShapeSize[] } | null = null;

  return (start, end, hung, begun, ended, isBeside) => {
    const seconds: number = end - start;
    const frames: Map<number, IFrameRates> = new Map();
    const move = (mover: number): IFrameRates => {
      const own: IFrameRates = frames.get(mover) ?? FRAME_RATES.move(movers[mover]!.move, start, end);
      frames.set(mover, own);
      return own;
    };
    const carried: Map<number, IFrameRates> = new Map();
    const carry = (link: number): IFrameRates => {
      const own: IFrameRates = carried.get(link) ??
        FRAME_RATES.carry(move(links[link]!.mover), FRAME_RATES.stay(beside[link]!));
      carried.set(link, own);
      return own;
    };
    const [first, , , last]: ReturnType<typeof hangThirds> = hung;
    const sizes: readonly IShapeSize[] = sizesOf(begun);
    const later: readonly IShapeSize[] = begun === ended ? sizes : sizesOf(ended);

    let worst: number = 0;
    const misses: IPartMiss[] = [];
    for (const { matter, own, swings, seats, ties, hasChains, carriers, firm } of parts) {
      const [before, after]: readonly IShapeSize[] = [sizes[matter]!, later[matter]!];
      /** Metres per second at which the rest shape goes over into another one, which it does evenly. */
      const slides: number = begun === ended ? 0 : slideOf(own, seats.size > 0);
      const spot: IRates = goes(Math.max(before!.far, after!.far), slides);
      const line: IRates = goes(Math.max(before!.apart, after!.apart), 2 * slides);
      const held: IRates | null = coverAll(
        [...seats].map(([mover, far]) => {
          const { place, turn }: IFrameRates = move(mover);
          return addRates(place, scaleRates(turn, far));
        }),
      );
      const [leads, slips]: readonly number[] = held === null ? [0, 0] : [missOf(held, seconds), missOfSpeed(held, seconds)];
      // What a link carries is stored by its places and speeds at both ends. Within a step in parts it goes on the cubic of the
      // readings, and only its speed at an end of the step is another one.
      if (held !== null)
        worst = Math.max(
          worst,
          (sizeTimes(held.terms[4]!, seconds * seconds * seconds * seconds) / 16) * (1 + SPARE),
          (leads! + (4 / 27) * seconds * slips!) * (1 + SPARE),
        );
      if (own.length === 0) continue;
      const lying: IRates = coverAll(carriers.map((link) => {
        const { place, turn }: IFrameRates = carry(link);
        return addRates(place, multiplyRates(turn, spot));
      }))!;
      const standing: number = missOf(
        held === null
          ? lying
          : coverRates(lying, ...carriers.map((link) => addRates(held, multiplyRates(carry(link).turn, line)))),
        seconds,
      );
      const pull: ILengthRates | null = swings.length === 0
        ? null
        : pullOf(matter, swings, lying, {
            from: start,
            to: end,
            begun: first.pulled,
            ended: last.pulled,
            movers: move,
          });
      const swinging: IRates | null = held === null || pull === null ? null : swingRates(pull, held, line, firm);
      misses.push({
        own,
        ties,
        hasChains,
        shifts: slides > 0,
        standing,
        swinging: swinging === null ? Infinity : missOf(swinging, seconds),
        slip: swinging === null ? Infinity : missOfSpeed(swinging, seconds),
        quick: pull === null || pull.vector.rest > 0 ? Infinity : pull.vector.terms[1]!,
        // The second rate of a cubic through four readings meets that of the way twice, and between it parts by half of the fourth
        // rate times the square of the time at most.
        noise: held === null || held.rest > 0 ? Infinity : 12 * sizeTimes(held.terms[4]!, seconds * seconds) * (1 + SPARE),
        seat: leads!,
        seatSlip: slips!,
      });

      /** Bound how fast the place of a point that hangs can change. `null` where nothing does. */
      function swingRates(
        { vector, square, least, greatest }: ILengthRates,
        seat: IRates,
        way: IRates,
        [soft, stiff]: readonly [number, number],
      ): IRates | null {
        const still = (link: number): IRates => addRates(seat, multiplyRates(carry(link).turn, way));
        // Nothing pulls at it, so it lies as the link carries it.
        if (greatest === 0) return coverAll(carriers.map(still));
        if (least === 0) return null;
        const { terms: [, ...changes], rest }: IRates = multiplyRates(vector, powerRates(square, least * least, -1 / 2));
        const toward: IRates = { terms: [1 + SPARE, ...changes], rest };
        const share: IRates = stiff === 0
          ? stillRates(1)
          : composeRates(powerRates(square, least * least, 1 / 2), shareOf(least, soft, stiff));
        return coverAll(carriers.map((link) => {
          const { turn }: IFrameRates = carry(link);
          const meets: IRates = multiplyRates(turn, toward);
          let near: number = 1;
          for (const { point, carriers: by } of swings)
            if (by.some((carrier) => carrier.link === link))
              near = Math.min(near, rangeBetween(meet(first.pulled, link, point), meet(last.pulled, link, point), meets, seconds).least);
          return addRates(
            seat,
            multiplyRates(partTurnRates(turn, toward, Math.max(-1, near), share), multiplyRates(turn, way)),
          );
        }));
      }
    }
    return {
      held: worst,
      divides: misses.every((miss) =>
        !miss.hasChains || (!miss.shifts && Math.max(miss.slip, miss.noise) < Infinity &&
          (miss.quick < Infinity || miss.own.every(({ point: { rate } }) => rate !== null)))),
      part: (state, course, length) => {
        let most: number = 0;
        for (const miss of misses) most = Math.max(most, missOfPart(miss, state, course, length));
        return most;
      },
      carry: (state, course, length, sum) => {
        let most: number = worst;
        for (const miss of misses) {
          if (most === Infinity) break;
          most = Math.max(most, carryPart(miss, state, course, length, sum));
        }
        return most;
      },
    };

    /** Bound how far the points of one loose part can leave the law over a part of the step. */
    function missOfPart(
      { own, ties, shifts, standing, swinging, slip, quick, noise, seat, seatSlip }: IPartMiss,
      state: Pick<ILooseState, "places" | "speeds">,
      course: ILagCourse,
      length: number,
    ): number {
      for (const point of ties) {
        const at: number = 3 * point;
        paths.places.set(course.from.subarray(at, at + 3), at);
        paths.speeds.set(course.leads.subarray(at, at + 3), at);
        paths.gains.set(course.gains.subarray(at, at + 3), at);
        paths.jerks[point] = upperHypot3(course.jerks[at]!, course.jerks[at + 1]!, course.jerks[at + 2]!);
        paths.noises[point] = noise;
        paths.ends[point] = seat + sizeTimes(noise, length * length) / 2;
        paths.leaves[point] = seatSlip + sizeTimes(noise, length);
      }
      let most: number = 0;
      for (const { point: { point, parent, way, rate: stated }, number } of own) {
        const rate: number = course.rates[number]!;
        const at: number = 3 * point;
        const bends: number = bendOf(stated, quick, way);
        let miss: number = rate === Infinity
          ? alongAtOnce(state, course, at, length, way > 0 ? swinging : standing)
          : boundLagPoint(state, course, at, length, rate, bends, swinging, seconds);
        if (point !== parent) {
          if (shifts) return Infinity;
          const fades: number = rate === Infinity ? 0 : AutoMovieGeometryMath.exp(-rate * length);
          miss += boundLagWay(
            paths, { point, parent }, state, course, rate, length, measurePair(begun, point, parent),
            { ...(rate === Infinity ? { gain: 0, jerk: 0 } : readLagAnswers(rate * length, fades)), fades },
            { place: swinging, speed: slip, drift: driftOf(bends) },
            isBeside,
          );
        }
        most = Math.max(most, miss);
        if (most === Infinity) return most;
      }
      return most;
    }

    /**
     * Carry the errors of the points of one loose part over a part of the step, and bound the greatest one of them, metres.
     *
     * The way of the step is compared twice: with what is stored of it, where the step begins, and with that of the law from the
     * begin of the request. The first one goes on the cubics of the readings here. What these miss counts in the second one alone.
     */
    function carryPart(
      { own, ties, shifts, standing, swinging, slip, quick, noise, seat, seatSlip }: IPartMiss,
      state: Pick<ILooseState, "places" | "speeds">,
      course: ILagCourse,
      length: number,
      sum: ILagSum,
    ): number {
      for (const point of ties) {
        const at: number = 3 * point;
        const apart = (read: (k: number) => number): number => upperHypot3(read(at), read(at + 1), read(at + 2));
        for (const [to, from] of [[paths.places, course.from], [paths.speeds, course.speeds], [paths.gains, course.gains]] as const)
          to.set(from.subarray(at, at + 3), at);
        paths.jerks[point] = apart((k) => course.jerks[k]!);
        paths.noises[point] = 0;
        // At an end of the step it has the place and the speed of its link, and not those of the cubic.
        paths.ends[point] = apart((k) =>
          course.to[k]! - (course.from[k]! + length * (course.speeds[k]! + length * (course.gains[k]! / 2 + (length * course.jerks[k]!) / 6))));
        paths.leaves[point] = apart((k) =>
          course.leaves[k]! - (course.speeds[k]! + length * (course.gains[k]! + (length * course.jerks[k]!) / 2)));
        sum.places[point] = seat;
        sum.speeds[point] = seatSlip;
        sum.gains[point] = noise;
        sum.shifts[point] = apart((k) => course.leads[k]! - state.speeds[k]!);
      }
      let most: number = 0;
      for (const { point: { point, parent, way, rate: stated }, number } of own) {
        const rate: number = course.rates[number]!;
        const at: number = 3 * point;
        if (point === parent) {
          // It lies with its link, so nothing of an earlier step is left in it.
          most = Math.max(most, rate === Infinity ? alongAtOnce(state, course, at, length, standing) : Infinity);
          continue;
        }
        if (shifts) return Infinity;
        const fades: number = rate === Infinity ? 0 : AutoMovieGeometryMath.exp(-rate * length);
        const wide: number = measurePair(begun, point, parent);
        const adds: number = boundLagWay(
          paths, { point, parent }, state, course, rate, length, wide,
          { ...(rate === Infinity ? { gain: 0, jerk: 0 } : readLagAnswers(rate * length, fades)), fades },
          STEADY, false,
        );
        if (adds === Infinity) return adds;
        if (wide === 0) {
          for (const errors of [sum.places, sum.speeds, sum.gains, sum.shifts]) errors[point] = errors[parent]!;
          continue;
        }
        const carried: number = carryLagError(sum, { point, parent }, {
          rate, seconds: length, wide,
          turn: paths.turns[point]!, pull: paths.pulls[point]!, need: paths.needs[point]!, off: paths.offs[point]!, slip: paths.slips[point]!,
          place: swinging, speed: slip, drift: driftOf(bendOf(stated, quick, way)),
          jump: paths.jumps[point]!, out: paths.outs[point]!,
          ends: paths.ends[point]!, leaves: paths.leaves[point]!, nextEnds: paths.ends[parent]!,
        });
        most = Math.max(most, (carried + adds + boundLagPoint(state, course, at, length, rate, 0, 0)) * (1 + SPARE));
        if (most === Infinity) return most;
      }
      return most;
    }

    /** Bound how far the square of the rate of a point can be from that of the step anywhere in it, per second squared. */
    function driftOf(bends: number): number {
      return (sizeTimes(bends, 2 * seconds) / 3) * (1 + SPARE);
    }

    /** Bound how fast the points of a part go in the rest shape, metres per second. */
    function slideOf(own: readonly INumbered[], hasSeats: boolean): number {
      let way: number = 0;
      const see = (point: number): void => {
        const at: number = 3 * point;
        way = Math.max(way, upperHypot3(ended[at]! - begun[at]!, ended[at + 1]! - begun[at + 1]!, ended[at + 2]! - begun[at + 2]!));
      };
      for (const { point: { point, carriers } } of own) {
        see(point);
        if (hasSeats) for (const { seat } of carriers) see(seat);
      }
      return (way / seconds) * (1 + SPARE);
    }
  };

  /** Measure the rest shape of each part: how far its points lie from the root, and from what holds them. */
  function sizesOf(base: Float64Array): readonly IShapeSize[] {
    if (known?.base === base) return known.sizes;
    const sizes: readonly IShapeSize[] = parts.map(({ own }) => {
      let [far, apartBy]: [number, number] = [0, 0];
      for (const { point: { point, carriers } } of own) {
        far = Math.max(far, upperHypot3(base[3 * point]!, base[3 * point + 1]!, base[3 * point + 2]!));
        for (const { seat } of carriers)
          apartBy = Math.max(apartBy, upperHypot3(
            base[3 * point]! - base[3 * seat]!,
            base[3 * point + 1]! - base[3 * seat + 1]!,
            base[3 * point + 2]! - base[3 * seat + 2]!,
          ));
      }
      return { far, apart: apartBy };
    });
    known = { base, sizes };
    return sizes;
  }
}

/** A law that a step solves as it is. */
const STEADY: ILagNoise = { place: 0, speed: 0, drift: 0 };

/** Bound how fast the square of the rate of a point can change, per second cubed. A stated one does not. */
function bendOf(stated: number | null, quick: number, way: number): number {
  return stated === null ? sizeTimes(quick, 1 / way) * (1 + SPARE) : 0;
}

/**
 * Bound the error of a point that goes along at once. Only its speed at the begin may be another one.
 *
 * @param miss Metres by which its place can leave the cubic.
 */
function alongAtOnce(
  { speeds }: Pick<ILooseState, "speeds">,
  course: Pick<ILagCourse, "speeds">,
  at: number,
  length: number,
  miss: number,
): number {
  const slips: number = upperHypot3(
    speeds[at]! - course.speeds[at]!,
    speeds[at + 1]! - course.speeds[at + 1]!,
    speeds[at + 2]! - course.speeds[at + 2]!,
  );
  return (miss + (4 / 27) * length * slips) * (1 + SPARE);
}

/** Bound a vector of a size that changes evenly. */
function goes(size: number, speed: number): IRates {
  return { terms: [size, speed, 0, 0, 0, 0], rest: 0 };
}

/**
 * Greatest Taylor coefficients of `x / (x + k)`, the share of the turn that a pull `x` brings about against a stiffness `k`.
 *
 * Behind order 0 they are `k / (x + k)^(n + 1)`, which falls with the pull and is greatest at `k = x / n`.
 *
 * @param least The least pull, above 0.
 * @param soft The least stiffness of all points.
 * @param stiff The greatest one.
 */
function shareOf(least: number, soft: number, stiff: number): readonly number[] {
  const out: number[] = [1];
  for (let order: number = 1; order < 6; ++order) {
    const worst: number = Math.min(stiff, Math.max(soft, least / order));
    let share: number = worst === Infinity ? 0 : worst / (least + worst);
    for (let k: number = 0; k < order; ++k) share /= least + worst;
    out.push(share * (1 + SPARE));
  }
  return out;
}

/** Read the cosine between what was down for a link and the pull at a point. */
function meet(
  { downs, pulls }: { readonly downs: readonly (readonly number[])[]; readonly pulls: Float64Array },
  link: number,
  point: number,
): number {
  const [x, y, z]: readonly number[] = downs[link]!;
  const [u, v, w]: Float64Array = pulls.subarray(3 * point, 3 * point + 3);
  return (x! * u! + y! * v! + z! * w!) / Math.sqrt(u! * u! + v! * v! + w! * w!);
}

function coverAll(all: readonly IRates[]): IRates | null {
  const [first, ...others]: readonly IRates[] = all;
  return first === undefined ? null : coverRates(first, ...others);
}

/** Bound how far a place leaves the cubic through its four readings. */
function missOf(rates: IRates, seconds: number): number {
  const { smooth, rough } = missOfRates(rates, seconds);
  return smooth + rough;
}

/** A point that follows, with its place in the list of all of them. */
interface INumbered {
  readonly point: ILooseLag.IPoint;
  readonly number: number;
}

/** What of a part does not change. */
interface ILagPart {
  readonly matter: number;

  /** Its points that no link holds. */
  readonly own: readonly INumbered[];

  /** Those among them that hang away from what holds them. */
  readonly swings: readonly ILooseLag.IPoint[];

  /** How far the farthest point that a mover holds lies from it, metres, by the number of the mover. */
  readonly seats: ReadonlyMap<number, number>;

  /** Its points that links hold. */
  readonly ties: readonly number[];

  /** Whether one of its points keeps a distance from another one. */
  readonly hasChains: boolean;

  /** The links that carry its points. */
  readonly carriers: readonly number[];

  /** Least and greatest pull of all points against which their stiffness is as strong, metres per second squared. */
  readonly firm: readonly [least: number, greatest: number];
}

/** What bounds a loose part over a step, however the step is divided. */
interface IPartMiss extends Pick<ILagPart, "own" | "ties" | "hasChains"> {
  /** Whether its rest shape changes, and the distances of its points with it. */
  readonly shifts: boolean;

  /** Metres by which a point that lies with its link can leave the cubic through its readings. */
  readonly standing: number;

  /** The same for one that hangs, and metres per second by which its speed can. */
  readonly swinging: number;
  readonly slip: number;

  /** How fast the pull can change, metres per second cubed. */
  readonly quick: number;

  /** What the acceleration of a held point can have beside that of its cubic, metres per second squared. */
  readonly noise: number;

  /** Metres, and metres per second, by which a held point can leave its cubic. */
  readonly seat: number;
  readonly seatSlip: number;
}

/** How large the rest shape of a part is, metres. */
interface IShapeSize {
  /** Greatest distance of a point from the root. */
  readonly far: number;

  /** Greatest distance of a point from the held one that carries it. */
  readonly apart: number;
}
