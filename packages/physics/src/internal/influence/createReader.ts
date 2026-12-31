import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import { FRAME } from "./FRAME";
import { FRAME_BOUNDS } from "./FRAME_BOUNDS";
import { FRAME_GAPS } from "./FRAME_GAPS";
import { FRAME_RATES } from "./FRAME_RATES";
import type { IFrameBound } from "./IFrameBound";
import type { IFrameGap } from "./IFrameGap";
import type { IFrameRates } from "./IFrameRates";
import type { IFrameShares } from "./IFrameShares";
import type { IGapCase } from "./IGapCase";
import type { IInfluenceBound } from "./IInfluenceBound";
import type { IInfluenceGap } from "./IInfluenceGap";
import type { ILinkBounds } from "./ILinkBounds";
import type { IPreparedInfluence } from "./IPreparedInfluence";
import type { IPreparedPush } from "./IPreparedPush";
import type { IRates } from "./IRates";
import type { IRateTime } from "./IRateTime";
import type { IWrenchRates } from "./IWrenchRates";
import { actsAt } from "./actsAt";
import { addGap } from "./addGap";
import { addRates } from "./addRates";
import { boundLinks } from "./boundLinks";
import { boundMoveRates } from "./boundMoveRates";
import { boundOver } from "./boundOver";
import { levelGap } from "./levelGap";
import { listFrameSeconds } from "./listFrameSeconds";
import { listJumps } from "./listJumps";
import { multiplyRates } from "./multiplyRates";
import { pushRates } from "./pushRates";
import { readBodyFrames } from "./readBodyFrames";
import { readSize } from "./readSize";
import { restBound } from "./restBound";
import { sizeTimes } from "./sizeTimes";
import { stillRates } from "./stillRates";
import { turnVector } from "./turnVector";
import { wayRates } from "./wayRates";
import { writeRootFrame } from "./writeRootFrame";

/** The pace over no time. */
const STILL: AutoMoviePhysicsInfluencePreparing.IPace = { speed: 0, turning: 0, acceleration: 0, twist: 0 };

/** Whether some part of the request is outside every law missing this bound. */
function available(
  influences: readonly IPreparedInfluence[],
  { start, end }: IAutoMovieMotionInterval,
  kind: "rates" | "varies",
): boolean {
  if (influences.every(({ law }) => law[kind] !== null)) return true;
  let until: number = start;
  const missing = influences.filter(({ law }) => law[kind] === null)
    .map(({ law }) => law.during).sort((a, b) => a.start - b.start);
  for (const time of missing) {
    if (time.start > until) return true;
    until = Math.max(until, time.end);
    if (until >= end) return false;
  }
  return until < end;
}

interface IReaderScratch {
  readonly gravity: AutoMoviePhysicsInfluencePreparing.IProps["gravity"];
  readonly root: Float64Array;
  readonly frames: readonly Float64Array[];
  readonly readWrench: Float64Array;
  readonly previous: Float64Array;

  /** The second at which the frames lie, or `null` before the first one. */
  placed: number | null;

  readonly point: Float64Array | null;
  readonly axes: Float64Array | null;
}

/** Seconds at which something changes in one influence. */
interface ILawSeconds {
  /** Where its force jumps, inside of the interval. */
  readonly jumps: readonly number[];

  /** Where the law of its limit may change, rising. */
  readonly knots: readonly number[];
}

/** Turn prepared influences on one body into functions of the state of its root. */
export function createReader(
  body: AutoMoviePhysicsInfluencePreparing.IBody,
  laws: readonly AutoMoviePhysicsInfluencePreparing.ILaw[],
  interval: IAutoMovieMotionInterval,
  influences: readonly IPreparedInfluence[],
  pushes: readonly IPreparedPush[],
  sample: { epoch: number },
  gravity: AutoMoviePhysicsInfluencePreparing.IProps["gravity"],
): AutoMoviePhysicsInfluencePreparing.IReader {
  const { start, end } = interval;
  const influenceSeconds: readonly ILawSeconds[] = influences.map((influence) => {
    const { source, law: { during, parts, inside }, others } = influence;
    const law: AutoMoviePhysicsInfluencePreparing.ILaw = laws[source]!;
    const frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = law.type === "tie" ? [law.a, ...law.over, law.b]
      : law.type === "fluid" ? [law.surface] : law.type === "field" ? [law.in] : [law.at, law.in];
    const jumps: readonly number[] = [
      during.start,
      during.end,
      ...others.flatMap(({ during: { start: from, end: to }, frame, curve }) => [
        from,
        to,
        ...[frame, curve].flatMap((one) => listJumps(one, Math.max(start, from), Math.min(end, to))),
      ]),
      ...[
        law.size,
        law.type === "tie"
          ? law.length
          : law.type === "fluid"
            ? (law.level ?? null)
            : null,
        ...frames,
      ].flatMap((curve) => listJumps(curve, start, end)),
    ].filter((second) => second > start && second < end);
    return { jumps, knots: parts?.bound || inside?.bound ? listKnots(body, influence, interval) : [] };
  });
  const scratch: IReaderScratch = {
    gravity,
    root: new Float64Array(FRAME),
    frames: [new Float64Array(FRAME * body.links.length)],
    readWrench: new Float64Array(6 * body.links.length),
    previous: new Float64Array(13),
    placed: null,
    point: pushes.length ? new Float64Array(FRAME) : null,
    axes: pushes.length ? new Float64Array(FRAME) : null,
  };
  return buildReader(body, interval, influences, influenceSeconds, pushes, sample, scratch);
}

/** List where the law of a limit may change: at its begin and end, and at every knot of what it reads. */
function listKnots(
  { links }: AutoMoviePhysicsInfluencePreparing.IBody,
  { law: { during, seconds } }: IPreparedInfluence,
  { start, end }: IAutoMovieMotionInterval,
): readonly number[] {
  const first: number = Math.max(start, during.start);
  const last: number = Math.min(end, during.end);
  return [
    ...new Set([
      during.start,
      ...seconds,
      ...links.flatMap(({ moves }) => listFrameSeconds(moves, first, last)),
      during.end,
    ]),
  ].filter((second) => second >= start && second <= end).sort((a, b) => a - b);
}

/** List where a law that shapes an influence begins, ends or may change. */
function listOthers(
  { others }: IPreparedInfluence,
  { start, end }: IAutoMovieMotionInterval,
): readonly number[] {
  return others.flatMap(({ during, frame, curve }) => [
    during.start,
    during.end,
    ...[frame, curve].flatMap((one) =>
      listFrameSeconds(one, Math.max(start, during.start), Math.min(end, during.end))),
  ]).filter((second) => second >= start && second <= end);
}

function buildReader(
  body: AutoMoviePhysicsInfluencePreparing.IBody,
  interval: IAutoMovieMotionInterval,
  influences: readonly IPreparedInfluence[],
  influenceSeconds: readonly ILawSeconds[],
  pushes: readonly IPreparedPush[],
  sample: { epoch: number },
  scratch: IReaderScratch,
): AutoMoviePhysicsInfluencePreparing.IReader {
  const { end } = interval;
  const jumpSet: Set<number> = new Set();
  for (let i: number = 0; i < pushes.length; ++i)
    jumpSet.add(pushes[i]!.law.during.start);
  for (const { jumps: own } of influenceSeconds)
    for (const second of own) jumpSet.add(second);
  const jumps: readonly number[] = [...jumpSet].sort((a, b) => a - b);
  const lastForce = influences.reduce((last, { law }) => Math.max(last, law.during.end), interval.start);
  const lastChanging = influences.reduce((last, { law }) => law.even ? last : Math.max(last, law.during.end), interval.start);

  const { root, frames, readWrench, previous } = scratch;
  const point = scratch.point;
  const axes = scratch.axes;
  const acts = (
    { law: { during } }: IPreparedInfluence,
    second: number,
  ): boolean => actsAt(during, second, end);
  // The integrator edits its state buffer in place. Compare the thirteen
  // physical coordinates, including both velocities, before reusing frames.
  const place = (second: number, state: Float64Array): void => {
    let same: boolean = scratch.placed === second;
    for (let k: number = 0; k < previous.length; ++k) {
      if (!Object.is(previous[k], state[k])) same = false;
      previous[k] = state[k];
    }
    if (same) return;
    scratch.placed = second;
    writeRootFrame(state, root, 0);
    readBodyFrames(body, second, root, frames[0]);
  };
  /** Bound how the links go from a state on, and place them at it. */
  const lead = (
    from: number,
    to: number,
    state: Float64Array,
    pace: AutoMoviePhysicsInfluencePreparing.IPace,
  ): ILinkBounds => {
    ++sample.epoch;
    place(from, state);
    const { reach } = restBound({ x: state[0]!, y: state[1]!, z: state[2]! });
    const linkBound: (link: number) => IFrameBound = boundLinks<IFrameBound>(
      body,
      { ...pace, reach: upperSum(reach, upperProduct(pace.speed, upperSum(to, -from))) },
      from,
      to,
      FRAME_BOUNDS,
    );
    // One body is prepared here, so each link that is asked for is one of its own.
    return (_body, link) => linkBound(link);
  };
  /** Seconds at which one of the forces may change its law, listed when the bound of their sum is first asked. */
  let changes: readonly number[] | undefined;
  /** The same with those of the laws that shape them, listed when a bound of their change is first asked. */
  let bends: readonly number[] | undefined;
  const listBends = (): readonly number[] => {
    bends ??= [
      ...new Set(influences.flatMap((influence) => [
        ...listKnots(body, influence, interval),
        ...listOthers(influence, interval),
      ])),
    ].sort((a, b) => a - b);
    return bends;
  };
  const limit = (
    influence: IPreparedInfluence,
    type: AutoMoviePhysicsInfluencePreparing.ILimit["type"],
    read: (second: number, links: readonly Float64Array[]) => number,
    bound: IInfluenceBound | null,
    offset: number,
    knots: readonly number[],
    range?: ((given: IGapCase) => readonly [number, number]) | null,
  ): AutoMoviePhysicsInfluencePreparing.ILimit => ({
    statement: influence.law.statement,
    type,
    over: (second, state): number => {
      if (!acts(influence, second)) return -Infinity;
      ++sample.epoch;
      place(second, state);
      return read(second, frames);
    },
    ...(bound && {
      bound: {
        knots,
        ...(range && {
          range: ((from, to, state, pace, apart) => {
            let least: number = Infinity;
            let greatest: number = -Infinity;
            // Each knot starts a new right reading, including at the closed end.
            let low: number = 0;
            let high: number = knots.length;
            while (low < high) {
              const mid: number = Math.floor((low + high) / 2);
              if (knots[mid]! <= from) low = mid + 1;
              else high = mid;
            }
            let start: number = from;
            for (;;) {
              const next: number = knots[low++] ?? Infinity;
              const stop: number = Math.min(next, to);
              if (!acts(influence, start)) least = -Infinity;
              else {
                // After a knot the new reference state is unknown. Enclose
                // every root through the end of this piece relative to the
                // original state, including acceleration before the knot.
                const time: number = upperSum(stop, -from);
                const gap: AutoMoviePhysicsInfluencePreparing.IApart = start === from ? apart : {
                  place: upperSum(apart.place, upperProduct(pace.speed, time)),
                  turn: upperSum(apart.turn, upperProduct(pace.turning, time)),
                  speed: upperSum(apart.speed, Math.min(2 * pace.speed, upperProduct(pace.acceleration, time))),
                  turning: upperSum(apart.turning, Math.min(2 * pace.turning, upperProduct(pace.twist, time))),
                };
                const [a, b] = range(compare(start, stop, state, pace, gap));
                least = Math.min(least, lowerSum(a, -offset));
                greatest = Math.max(greatest, upperSum(b, -offset));
              }
              if (next > to || start === to) return [least, greatest];
              start = next;
            }
          }) satisfies AutoMoviePhysicsInfluencePreparing.LimitRange,
        }),
        most: (from, to, state, pace): number => {
          // Its begin and its end are knots, so it acts all the time or never.
          if (!acts(influence, from)) return -Infinity;
          const links: ILinkBounds = lead(from, to, state, pace);
          return upperSum(bound(from, to, frames, links), -offset);
        },
      },
    }),
  });
  /** Add what the links receive about their own origins, about that of the root. */
  const gather = (wrench: Float64Array, out: Float64Array): void => {
    for (let link: number = 0; link < body.links.length; ++link) {
      const offset: number = FRAME * link;
      const x: number = frames[0][offset] - root[0];
      const y: number = frames[0][offset + 1] - root[1];
      const z: number = frames[0][offset + 2] - root[2];
      const at: number = 6 * link;
      const fx: number = wrench[at];
      const fy: number = wrench[at + 1];
      const fz: number = wrench[at + 2];
      out[0] += fx;
      out[1] += fy;
      out[2] += fz;
      out[3] += wrench[at + 3] + y * fz - z * fy;
      out[4] += wrench[at + 4] + z * fx - x * fz;
      out[5] += wrench[at + 5] + x * fy - y * fx;
    }
  };
  /** Place the links at a state, and bound how they go on and how far those of a near state are away then. */
  const compare = (
    from: number,
    to: number,
    state: Float64Array,
    pace: AutoMoviePhysicsInfluencePreparing.IPace,
    apart: AutoMoviePhysicsInfluencePreparing.IApart,
  ): IGapCase => {
    const bounds: ILinkBounds = lead(from, to, state, pace);
    const length: number = to === from ? 0 : upperSum(to, -from);
    const speed: number = boundOver(upperHypot3(state[7]!, state[8]!, state[9]!), pace.acceleration, length, pace.speed);
    const turning: number = boundOver(upperHypot3(state[10]!, state[11]!, state[12]!), pace.twist, length, pace.turning);
    const gap: IFrameGap = {
      reach: (upperHypot3(state[0]!, state[1]!, state[2]!) + sizeTimes(speed, length) + apart.place) * (1 + SPARE),
      speed: (speed + apart.speed) * (1 + SPARE),
      turning: (turning + apart.turning) * (1 + SPARE),
      place: apart.place,
      turn: Math.min(2, apart.turn),
      // The speeds of the root are numbers of the state by themselves.
      drift: 0,
      sway: 0,
      slip: apart.speed,
      spin: apart.turning,
    };
    const linkGap: (link: number) => IFrameGap = boundLinks<IFrameGap>(body, gap, from, to, FRAME_GAPS);
    const linkRide: (link: number) => IFrameBound =
      boundLinks<IFrameBound>(body, restBound({ x: 0, y: 0, z: 0 }), from, to, FRAME_BOUNDS);
    return {
      second: from,
      to,
      length,
      root,
      links: frames,
      gap,
      gaps: (_body, link) => linkGap(link),
      bounds,
      rides: (_body, link) => linkRide(link),
    };
  };
  /** Bound how far the sum of all influences differs between two states at the same second of a time. */
  const vary = (enclose: boolean): AutoMoviePhysicsInfluencePreparing.Vary => (from, to, state, pace, apart) => {
    // Their begins and ends are knots, so each acts all the time or never.
    const acting: readonly IPreparedInfluence[] = influences.filter((influence) => acts(influence, from));
    let sum: IInfluenceGap = levelGap(0);
    if (acting.length > 0) {
      if (acting.some(({ law }) => law.varies === null && !(enclose && law.enclosure)))
        return { force: Infinity, moment: Infinity, driving: { force: Infinity, moment: Infinity } };
      const given: IGapCase = compare(from, to, state, pace, apart);
      for (const { law } of acting) {
        const { force, moment }: IInfluenceGap = (law.varies ?? law.enclosure!.varies)(given);
        sum = { force: addGap(sum.force, force), moment: addGap(sum.moment, moment) };
      }
    }
    const { force, moment }: IInfluenceGap = sum;
    return {
      force: (force.placed + force.sped) * (1 + SPARE),
      moment: (moment.placed + moment.sped) * (1 + SPARE),
      driving: {
        force: (force.placed + force.driven) * (1 + SPARE),
        moment: (moment.placed + moment.driven) * (1 + SPARE),
      },
    };
  };
  /** Bound how fast the sum of all influences changes while the root goes from one state to a later one. */
  const follow = (enclose: boolean): AutoMoviePhysicsInfluencePreparing.Follow => (from, to, begin, end, way) => {
    let sum: IWrenchRates = { force: stillRates(0), moment: stillRates(0) };
    const acting: readonly IPreparedInfluence[] = influences.filter((influence) => acts(influence, from));
    if (acting.length === 0) return sum;
    if (acting.some(({ law }) => law.rates === null && !(enclose && law.enclosure))) {
      const unknown: IRates = { terms: [Infinity, Infinity, Infinity, Infinity, Infinity, Infinity], rest: Infinity };
      return { force: unknown, moment: unknown };
    }
    const seconds: number = to - from;
    // Both ends are read together, and one placement holds one of them.
    ++sample.epoch;
    place(to, end);
    const ended: readonly Float64Array[] = [frames[0]!.slice()];
    place(from, begin);
    const begun: readonly Float64Array[] = [frames[0]!.slice()];
    const moved: IFrameRates = wayRates(begin, way, seconds);
    const linkRates: (link: number) => IFrameRates = boundLinks(body, moved, from, to, FRAME_RATES);
    const time: IRateTime = { from, to, seconds, begun, ended, chord: true, links: (_body, link) => linkRates(link) };
    const levers: Map<number, IRates> = new Map();
    for (const { law } of acting)
      for (const [index, { force, moment }] of (law.rates ?? law.enclosure!.rates)(time).entries()) {
        const link: number = law.links[index]!;
        let lever: IRates | undefined = levers.get(link);
        if (lever === undefined) {
          const { moves } = body.links[link]!;
          lever = moves ? multiplyRates(moved.turn, boundMoveRates(moves, from, to).place) : stillRates(0);
          levers.set(link, lever);
        }
        const pushed: IWrenchRates = pushRates(sum, lever, force);
        sum = { force: pushed.force, moment: addRates(pushed.moment, moment) };
      }
    return sum;
  };
  // Cover every combination of active intervals, including the force-free
  // tail. Releasing a statement builds this sum from the surviving laws.
  let buoyancy: number = pushes.length === 0 ? 0 : Infinity;
  for (const { law } of influences) {
    if (law.buoyancy === undefined) {
      buoyancy = Infinity;
      break;
    }
    buoyancy = upperSum(buoyancy, law.buoyancy);
  }
  return {
    jumps,
    ...(buoyancy < Infinity && { dissipative: true as const }),
    ...(buoyancy > 0 && buoyancy < Infinity && { buoyancy, buoyancyGravity: scratch.gravity }),
    pushes: pushes.map(
      (
        { load, law: { statement, during: { start: at }, size, impulse, moment }, place: readPlace, axes: readAxes, varies, enclosure },
      ): AutoMoviePhysicsInfluencePreparing.IPush => ({
        second: at,
        statement,
        read: (state, out): void => {
          ++sample.epoch;
          place(at, state);
          const shares: IFrameShares | null = readPlace(at, frames, point!.fill(0));
          readAxes(at, frames, axes!.fill(0));
          const share: number = readSize(size, at);
          const wrench: Float64Array = readWrench.fill(0);
          load.add(
            shares,
            frames,
            point!,
            turnVector(axes!, impulse, share),
            moment ? turnVector(axes!, moment, share) : [0, 0, 0],
            wrench,
          );
          out.fill(0, 0, 6);
          gather(wrench, out);
        },
        ...((varies || enclosure) && {
          [varies ? "varies" : "enclosure"]: (
            state: Float64Array,
            apart: AutoMoviePhysicsInfluencePreparing.IApart,
          ): AutoMoviePhysicsInfluencePreparing.IWrenchSize => {
            // Nothing goes on within one second, and no speed enters a push.
            const { force, moment: turns }: IInfluenceGap = (varies ?? enclosure!)(compare(at, at, state, STILL, apart));
            return { force: force.placed, moment: turns.placed };
          },
        }),
      }),
    ),
    even: influences.every(({ law }) => law.even),
    // A law ending at the request boundary still owns the closed endpoint.
    ...(lastForce < end && { freeFrom: lastForce }),
    ...(lastChanging < lastForce && lastChanging < end && { evenFrom: lastChanging }),
    limits: influences.flatMap((influence, index) => {
      const { parts, inside } = influence.law;
      const { knots } = influenceSeconds[index]!;
      return [
        ...(parts ? [limit(influence, "parts", (second, links) => parts.pull(second, links) - parts.most, parts.bound, parts.most, knots, parts.range)] : []),
        ...(inside ? [limit(influence, "inside", (second, links) => inside.read(second, links)[1], inside.bound, 0, knots)] : []),
      ];
    }),
    ...(influences.every(({ law }) => law.force !== null) && {
      size: {
        get knots(): readonly number[] {
          changes ??= [
            ...new Set(influences.flatMap((influence) => listKnots(body, influence, interval))),
          ].sort((a, b) => a - b);
          return changes;
        },
        most: (from, to, state, pace): number => {
          const acting: readonly IPreparedInfluence[] = influences.filter((influence) => acts(influence, from));
          if (acting.length === 0) return 0;
          const links: ILinkBounds = lead(from, to, state, pace);
          return acting.reduce((sum, { law }) => upperSum(sum, law.force!(from, to, frames, links)), 0) * (1 + SPARE);
        },
      } satisfies AutoMoviePhysicsInfluencePreparing.ILimitBound,
    }),
    ...(available(influences, interval, "varies") && {
      varies: {
        get knots(): readonly number[] {
          return listBends();
        },
        read: vary(false),
      } satisfies AutoMoviePhysicsInfluencePreparing.IVariationBound,
    }),
    ...(available(influences, interval, "rates") && {
      changes: {
        get knots(): readonly number[] {
          return listBends();
        },
        read: follow(false),
      } satisfies AutoMoviePhysicsInfluencePreparing.IChangeBound,
    }),
    ...(influences.some(({ law }) => law.enclosure) && {
      enclosure: {
        changes: { get knots() { return listBends(); }, read: follow(true) },
        varies: { get knots() { return listBends(); }, read: vary(true) },
      },
    }),
    release: (statement) => {
      const nextInfluences: IPreparedInfluence[] = [];
      const nextSeconds: ILawSeconds[] = [];
      for (let i: number = 0; i < influences.length; ++i) {
        if (influences[i]!.law.statement !== statement) {
          nextInfluences.push(influences[i]!);
          nextSeconds.push(influenceSeconds[i]!);
        }
      }
      return buildReader(
        body,
        interval,
        nextInfluences,
        nextSeconds,
        pushes.filter(({ law }) => law.statement !== statement),
        sample,
        scratch,
      );
    },
    read: (second, state, out): void => {
      out.fill(0, 0, 6);
      let first: number = -1;
      for (let i: number = 0; i < influences.length; ++i) {
        if (acts(influences[i]!, second)) {
          first = i;
          break;
        }
      }
      if (first < 0) return;
      ++sample.epoch;
      place(second, state);
      readWrench.fill(0);
      for (let i: number = first; i < influences.length; ++i) {
        const influence: IPreparedInfluence = influences[i]!;
        if (acts(influence, second)) influence.law.act(second, frames, readWrench);
      }
      gather(readWrench, out);
    },
  };
}
