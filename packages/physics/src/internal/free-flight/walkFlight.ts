import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IEarliestImpact } from "../continuous-contact/IEarliestImpact";
import { findEarliestImpact } from "../continuous-contact/findEarliestImpact";
import type { IPassing } from "../influence/IPassing";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightEvent } from "./IFlightEvent";
import type { IFlightMark } from "./IFlightMark";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import type { IFlown } from "./IFlown";
import { PROVED } from "./PROVED";
import { STATE } from "./STATE";
import { bounceBall } from "./bounceBall";
import { findLimitPassing } from "./findLimitPassing";
import { findMeeting } from "./findMeeting";
import { fliesStraight } from "./fliesStraight";
import { holdFlight } from "./holdFlight";
import { holdRoot } from "./holdRoot";
import { keepsForces } from "./keepsForces";
import { placeMove } from "./placeMove";
import { pointAllowance } from "./pointAllowance";
import { prepareArc } from "./prepareArc";
import { prepareFlightSweep } from "./prepareFlightSweep";
import { prepareFlightEvents } from "./prepareFlightEvents";
import { prepareLimitRoot } from "./prepareLimitRoot";
import { pushBody } from "./pushBody";
import { readGap } from "./readGap";
import { readPassing } from "./readPassing";
import { rideSolid } from "./rideSolid";
import { rollBall } from "./rollBall";
import { slowFlight } from "./slowFlight";
import { stepFreely } from "./stepFreely";
import { withFlightScratch } from "./withFlightScratch";
import { writeBallBox } from "./writeBallBox";
import { writeFlightPieces } from "./writeFlightPieces";
import { writeRoot } from "./writeRoot";

/**
 * Follow a body from touch to touch.
 *
 * In the air it flies its parabola, on a surface a ball slides, rolls and comes to rest, and in what it passes through it is
 * slowed. At each touch it bounces, stays, sticks or enters, as the pair states. A tie that is pulled
 * too hard lets it go on without it.
 *
 * A touch whose other side answers too ends the flight, and so does every one that a single contact does not
 * decide: that of a body that is no ball, and that of a ball which stays between two solids.
 *
 * @param begin About the centre of mass at the begin.
 * @param known The free flight from that begin as far as it was followed already, or `null`. It is taken over
 *   as long as nothing else moves the body.
 */
export function walkFlight(
  given: IFlightCase,
  begin: Float64Array,
  start: number,
  end: number,
  known: readonly IFlightWay[] | null = null,
): IFlown {
  given.work?.debit("attempts");
  return withFlightScratch(given.work, (allocate) => walk(given, begin, start, end, known, allocate));
}

/** The broadphase boxes live for this walk alone, including in discarded trials. */
function walk(
  given: IFlightCase,
  begin: Float64Array,
  start: number,
  end: number,
  known: readonly IFlightWay[] | null,
  allocate: (length: number) => Float64Array,
): IFlown {
  const { report, need, body, mass, ball, equal, gravity, solids, distance, angle, near } = given;
  const touches: AutoMoviePhysicsFlight.ITouched[] = [];
  const exits: AutoMoviePhysicsFlight.IExit[] = [];
  const parted: AutoMoviePhysicsFlight.IParted[] = [];
  const stretches: AutoMoviePhysicsFlight.IStretch[] = [];
  const ways: IFlightWay[] = [];
  /** Solids that it is still at, with the gap at the last touch. */
  const held: Map<number, number> = new Map();
  // Only a gap smaller than the greatest admitted drift can change the verdict of a walk.
  let gaps: Map<number, { gap: number; last: number }> | undefined;
  let missed: number | undefined;
  let previous: number | undefined;
  let departure = -1;
  let allowance: number | undefined;
  const clear = (solid: number, gap: number): void => {
    allowance ??= upperProduct(upperDiv(PROVED * near, distance), pointAllowance(given));
    if (gap > allowance) return;
    const step = ways.length;
    // The window of the preceding impact can only explain the initial approach.
    if (previous === solid && departure + 1 >= step) {
      departure = step;
      return;
    }
    gaps ??= new Map();
    const before = gaps.get(solid);
    if (before && before.last + 1 >= step) {
      before.gap = Math.min(before.gap, gap);
      before.last = step;
    } else {
      if (before) missed = Math.min(missed ?? Infinity, before.gap);
      gaps.set(solid, { gap, last: step });
    }
  };
  // A clear step or another event separates a near miss from a later touch.
  const finishSpan = (next?: number): void => {
    if (gaps) {
      for (const { gap } of gaps.values()) missed = Math.min(missed ?? Infinity, gap);
      gaps.clear();
    }
    previous = next;
    departure = ways.length - 1;
  };
  const passed: Set<number> = new Set();
  /** Statements whose centre was within the body where that has no volume. */
  const within: Set<number> = new Set();
  /** A speed that shifts the place by less than the error over all of the time is none. */
  const still: number = distance / (end - start);
  /** The case with the influences that still act. */
  let current: IFlightCase = given;
  let events = prepareFlightEvents(given.outside);
  const patches = new Map<number, (press: number) => number>();
  let state: Float64Array = begin;
  let now: number = start;
  let support: number = -1;
  /** Normal of what bears it now and the gap to it, or `null` when they have to be read. */
  let stood: Pick<IFlightTouch, "normal" | "gap" | "lower"> | null = null;
  let ride: number = -1;
  let count: number = 0;
  /** Whether nothing but the forces has moved it so far. */
  let isFree: boolean = true;
  /** Number of the first movements of which that holds. */
  let free: number = 0;
  /** Whether the forces of one of these may change, so that the first touch comes a little early or late. */
  let strained: boolean = false;
  /** Whether a step behind those depends on its length. */
  let stepped: boolean = false;
  const marks: IFlightMark[] = [];
  /** Number of the first movement that depends on its length, in the air or behind that. */
  let estimated: number = -1;
  /** What happened since the last movement. */
  let event: IFlightEvent | null = null;
  const note = (next: IFlightEvent): void => {
    // Parting at the impulse has no intervening path. The first outgoing
    // approach still starts at the solid that gave that impulse.
    if (event?.type !== "touch" || next.type !== "release")
      finishSpan("touch" in next ? next.touch.solid :
        next.type === "departure" && estimated >= 0 ? next.solid : undefined);
    event = event === null ? next :
      event.type === "touch" && next.type === "release"
        ? { ...event, released: [...(event.released ?? []), next.statement] } :
      event.type === "release" && next.type === "release"
        ? { ...event, also: [...(event.also ?? []), next.statement] } :
      next.type === "touch" && event.type === "release"
        ? { ...next, released: [event.statement, ...(event.also ?? [])] } : { type: "open" };
  };
  /** The touch since which nothing has moved the body, or `null`. */
  const readTouch = (): IFlightTouch | null => (event?.type === "touch" ? event.touch : null);
  /** Greatest bounded depth of a step in a convex solid, metres. */
  let deep: number = 0;

  const tell = (
    { second, solid, point: [x, y, z], normal: [nx, ny, nz] }: IFlightTouch,
    impulse: IAutoMovieVector3 | null,
  ): AutoMoviePhysicsFlight.ITouched =>
    ({
      second,
      solid,
      point: { x, y, z },
      normal: { x: nx, y: ny, z: nz },
      impulse,
    });
  const finish = (stopped: AutoMoviePhysicsFlight.ITouched | null, incoming?: IFlightWay): IFlown => {
    finishSpan();
    let movement: IFlown["move"] | undefined;
    let uncertain = false;
    return {
      // A trial for a rebound only needs the endpoint of the last arc.
      // Fit the whole path on the first request for the movement.
      get move() {
        movement ??= ways.length === 0
          ? holdRoot(writeRoot(body, now, state, 1), now)
          : writeFlightPieces(body, ways, distance, angle, () => { uncertain = true; });
        return movement;
      },
      get uncertainFit() {
        return uncertain;
      },
      stretches,
      touches,
      exits,
      parted,
      stopped,
      incoming,
      until: end,
      ways,
      stepped: stepped || (estimated >= 0 && (missed !== undefined || stopped !== null ||
        given.outside?.limits.some(({ type }) => type === "parts") === true)),
      marks,
      first: estimated,
      missed: stopped ? 0 : missed,
      deep,
      free: ways.slice(0, free),
      end: now,
    };
  };
  const extend = (
    kind: AutoMoviePhysicsFlight.IStretch["kind"],
    solid: number | null,
    to: number,
  ): void => {
    const before = stretches[stretches.length - 1];
    if (before?.kind === kind && before.solid === solid)
      stretches[stretches.length - 1] = {
        kind,
        solid,
        interval: { start: before.interval.start, end: to },
      };
    else stretches.push({ kind, solid, interval: { start: now, end: to } });
  };
  let placed: Float64Array | undefined;
  let placedAt: number | undefined;
  let at: Float64Array | undefined;
  const readNow = (solid: number): IFlightTouch => {
    if (!placed || at !== state || placedAt !== now) {
      placed = writeRoot(body, now, state, 1);
      at = state;
      placedAt = now;
    }
    return readGap(given, placed, solid, now);
  };
  function apart(read: IFlightTouch): boolean {
    return (read.projected ? read.upper ?? read.gap : read.lower ?? read.gap) > near;
  }
  let force: Float64Array | undefined;
  /** Speed at which a ball leaves a touch along its normal. */
  const readLeave = (
    { solid, second, normal: [nx, ny, nz] }: IFlightTouch,
    own: Float64Array,
  ): number => {
    // The normal of a ball runs through its centre, so its turning adds nothing along it.
    const [x, y, z] = readPassing(solids[solid], second, own);
    return x * nx + y * ny + z * nz;
  };
  /**
   * Let a ball go from a touch.
   *
   * An outward rebound from a certified zero starts a new approach, just
   * like a rebound from the positive side of a root bracket. Waiting for
   * a gap of near would miss hops between distance and near and move
   * their next impact to a penetration of near.
   */
  const leave = (touch: IFlightTouch): void => {
    const onSurface = touch.lower === 0 && touch.upper === 0;
    if ((touch.gap > 0 || onSurface) && readLeave(touch, state) > still) held.delete(touch.solid);
    else held.set(touch.solid, 0);
  };
  /** Whether a ball that leaves a touch so slowly comes back before it is away by more than the error. */
  const settles = (
    touch: IFlightTouch,
    own: Float64Array,
    either: boolean,
    leave: number = readLeave(touch, own),
  ): boolean => {
    const { second, normal: [nx, ny, nz] } = touch;
    const { outside } = current;
    let ax = gravity.x, ay = gravity.y, az = gravity.z;
    if (outside) {
      if (force) force.fill(0);
      else force = new Float64Array(6);
      outside.read(second, writeRoot(body, second, own, 1), force);
      const share = 1 / mass;
      ax += share * force[0]!;
      ay += share * force[1]!;
      az += share * force[2]!;
    }
    const pull = -(ax * nx + ay * ny + az * nz);
    return pull > 0 &&
      (leave *
        (either ? Math.abs(leave) : Math.max(0, leave))) / (2 *
        pull) < distance;
  };

  const meets: readonly number[] = given.links && end > start
    ? given.meets
    : [];
  // Keep stationary bounds across all arcs. Moving and unbounded solids
  // retain the whole space and go through the contact search.
  const staticBoxes: Float64Array | null = given.links && meets.length > 0
    ? allocate(6 * solids.length)
    : null;
  if (staticBoxes !== null && given.links) {
    const solidPose: Float64Array = new Float64Array(7);
    const offset = new Float64Array(3);
    const { balls } = given.links;
    for (const solid of meets) {
      const base: number = 4 * (solid + 1);
      const box = 6 * solid;
      const radius = balls[base + 3]!;
      if (radius === Infinity || !standsWithin(solids[solid]!, start, end, "right")) {
        staticBoxes.fill(-Infinity, box, box + 3);
        staticBoxes.fill(Infinity, box + 3, box + 6);
        continue;
      }
      placeMove(solids[solid]!, start, solidPose, 0);
      writeBallBox(solidPose, 0, balls, base, radius, offset, staticBoxes, box);
    }
  }
  for (const solid of meets) {
    const read: IFlightTouch = readNow(solid);
    if (apart(read)) continue;
    const { response, keeps } = solids[solid];
    if (response === null && keeps && (read.projected ? read.lower ?? read.gap : read.upper ?? read.gap) < -near) {
      // It begins inside, so it is slowed from the begin on.
      need("mass");
      passed.add(solid);
      continue;
    }
    // A resolved inward speed at an exact initial contact must reach
    // the impact solve before support can remove its normal momentum.
    const speed = ball !== null && keeps && response !== null && response !== "sticks" &&
      read.lower === 0 && read.upper === 0 ? readLeave(read, state) : undefined;
    if (speed !== undefined && speed < -still) continue;
    // A ball that lies still on a surface, or moves along it, is borne by it.
    if (
      ball !== null && support < 0 && keeps && response !== null && response !== "sticks"
      && (read.lower ?? read.gap) >= -distance && (read.upper ?? read.gap) <= distance
      && settles(read, state, true, speed)
    )
      [support, stood] = [solid, read];
    else if (speed === undefined || speed <= still) held.set(solid, read.gap);
  }

  while (now < end) {
    if (count >= TOUCHES) {
      report.tell(
        "undecided",
        [touches.length, now],
        `at most ${TOUCHES} touches`,
        `After ${touches.length} touches the body still changes what it does at second ${now}. It stays there from then on.`,
        "Shorten the time, or lower the restitution.",
      );
      state = state.slice();
      state.fill(0, 7);
      ways.push(
        prepareArc({
          state,
          start: now,
          end,
          pull: [0, 0, 0],
          twist: [0, 0, 0],
        }),
      );
      // It does not follow from any law that the body stays there.
      marks.push({ outside: current.outside, support: -1, ride: -1, passed: NONE, holder: -1, event: { type: "open" } });
      extend("rests", ride >= 0 ? ride : support >= 0 ? support : null, end);
      now = end;
      break;
    }
    const { outside } = current;
    const room: number = events?.until(now, end) ?? end;
    let way: IFlightWay;
    let departs: boolean = false;
    let kind: AutoMoviePhysicsFlight.IStretch["kind"] = "flies";
    /** Of what it overlaps, the solid that holds it for this step. */
    let holder: number = -1;
    if (ride >= 0 || support >= 0 || passed.size > 0) isFree = false;
    // What follows such a touch depends on the steps before it, even where its own ones are formulas.
    if (!isFree && strained) stepped = true;
    if (ride >= 0) {
      way = rideSolid(solids[ride], state, now, end);
      kind = "rests";
    } else if (support >= 0) {
      need("mass");
      need("inertia");
      const roll = rollBall(current, support, state, now, room, still, patches, stood);
      if (!roll) {
        // It leaves the surface. Right behind a touch that is its bounce.
        const bounce: IFlightTouch | null = readTouch();
        if (bounce) leave(bounce);
        else {
          note({ type: "departure", solid: support });
          held.set(support, 0);
        }
        [support, count] = [-1, count + 1];
        continue;
      }
      if (!equal && roll.kind !== "rests")
        return finish(tell(readNow(support), null));
      ({ way, kind, stood } = roll);
      departs = roll.departs === true;
      stepped ||= !roll.exact;
      // Without a bound nothing is known of the depth. The estimate of the steps tells that.
      if (roll.depth < Infinity) deep = Math.max(deep, roll.depth);
    } else if (passed.size > 0) {
      const slowed: IFlightWay | number = slowFlight(
        current,
        passed,
        state,
        now,
        room,
        still,
      );
      if (typeof slowed === "number") {
        holder = slowed;
        current = { ...current, sway: undefined };
        way = holdFlight(current, passed, holder, state, now, room, still);
        kind = "rests";
      } else {
        way = slowed;
        stepped ||= !fliesStraight(current, passed, way);
      }
    } else {
      // A free flight has one movement for each step so far.
      const ahead: IFlightWay | undefined = isFree ? known?.[ways.length] : undefined;
      way = ahead && ahead.end <= room ? ahead : stepFreely(current, state, now, room);
      if (isFree) strained ||= !keepsForces(current, way);
      else stepped ||= !keepsForces(current, way);
    }

    // The step ends where a tie gives way, where the body leaves what it passes, or at a touch.
    const path: IFlightWay = way;
    let last: number = way.end;
    let left: number = -1;
    /** Where it comes out of that solid. */
    let exit: IFlightTouch | null = null;
    let gives: number | null = null;
    let touch: IFlightTouch | null = null;
    /** Limits that may be passed unseen, each with the second behind which that is so. */
    const opens: [AutoMoviePhysicsInfluencePreparing.ILimit, number][] = [];
    let root: ReturnType<typeof prepareLimitRoot> | undefined;
    /** The first second until another one at which a limit is passed. */
    const findPassed = (
      limit: AutoMoviePhysicsInfluencePreparing.ILimit,
      until: number,
    ): number | null => {
      root ??= prepareLimitRoot(body, path, now, path.end);
      const { second, open }: IPassing = findLimitPassing(body, path, limit, now, until, root);
      if (open !== null) opens.push([limit, open]);
      return second;
    };
    const limits: readonly AutoMoviePhysicsInfluencePreparing.ILimit[] = outside?.limits ??
      [];
    const tie: IEarliestImpact<number> = findEarliestImpact<number>(
      limits.length,
      now,
      last,
      (index, until) => (limits[index]!.type === "parts" ? findPassed(limits[index]!, until) : null),
      (second) => second,
    );
    if (tie.index !== null)
      [last, gives] = [tie.end, limits[tie.index]!.statement];
    if (last > now) {
      for (const solid of passed) {
        if (solid === holder) continue;
        // Just behind the touch it is inside, unless it only grazes.
        const [x, y, z] = readPassing(solids[solid], now, state);
        const pace: number = Math.sqrt(x * x + y * y + z * z);
        const out: IFlightTouch | null = findMeeting(
          current,
          way,
          solid,
          Math.min(last, now + (pace > 0 ? (2 * distance) / pace : 0)),
          last,
          null,
          true,
        );
        if (out && out.second < last)
          [last, left, exit, gives] = [out.second, solid, out, null];
      }
      let first = 0;
      while (first < meets.length &&
        (meets[first] === ride || meets[first] === support || passed.has(meets[first]!)))
        ++first;
      if (first < meets.length) {
        const sweep = prepareFlightSweep(current, way, now, last);
        let wayBox: Float64Array | null = null;
        const reach = upperSum(sweep.reach, near);
        if (way.bound && reach < Infinity) {
          wayBox = new Float64Array(6);
          way.bound(now, last, reach, wayBox);
        }
        /** The second up to which the box around the way reaches. */
        let boxed: number = last;
        let candidates: number[] | undefined;
        const met: IEarliestImpact<IFlightTouch> = findEarliestImpact<IFlightTouch>(
          meets.length - first,
          now,
          last,
          (index, until) => {
            const solid: number = meets[first + index]!;
            if (solid === ride || passed.has(solid) || solid === support) return null;
            if (wayBox !== null && staticBoxes !== null) {
              if (until < boxed) {
                boxed = until;
                path.bound?.(now, until, reach, wayBox);
              }
              const box = 6 * solid;
              if (
                wayBox[3]! < staticBoxes[box]! || wayBox[0]! > staticBoxes[box + 3]! ||
                wayBox[4]! < staticBoxes[box + 1]! || wayBox[1]! > staticBoxes[box + 4]! ||
                wayBox[5]! < staticBoxes[box + 2]! || wayBox[2]! > staticBoxes[box + 5]!
              )
                return null;
            }
            const compare: boolean = strained || stepped;
            let least = Infinity;
            const found: IFlightTouch | null = findMeeting(
              current,
              path,
              solid,
              now,
              until,
              held.get(solid) ?? null,
              false,
              sweep,
              compare ? (gap) => { least = Math.min(least, gap); } : undefined,
            );
            if (compare && found) (candidates ??= []).push(solid);
            else if (least < Infinity) clear(solid, least);
            return found;
          },
          ({ second }) => second,
        );
        if (met.impact !== null)
          [last, touch, left, gives] = [met.end, met.impact, -1, null];
        // A hit is bracketed in the current step. Only the adjoining run of
        // small gaps belongs to its approach, even when no other solid intervenes.
        if (touch && gaps?.get(touch.solid)?.last === ways.length - 1) gaps.delete(touch.solid);
        // A discarded proposal may have touched beyond the cut. Only its prefix
        // competes with the chosen event. Reuse the full step's speed and origin.
        if (candidates && last > now) {
          for (const solid of candidates) {
            if (solid === touch?.solid) continue;
            const other = findMeeting(current, path, solid, now, last, held.get(solid) ?? null,
              false, sweep, (gap) => clear(solid, gap));
            if (other) clear(solid, 0);
          }
        }
      }
      for (const limit of limits) {
        const { statement } = limit;
        const second: number | null = limit.type === "inside" && !within.has(statement)
          ? findPassed(limit, last)
          : null;
        if (second === null) continue;
        within.add(statement);
        report.tell(
          "missing",
          [statement, second],
          "solids that bound a volume",
          `The centre of the field of statement ${statement} is within the body at second ${second}, and its solids there bound no volume, so nothing tells how its mass is spread. It is assumed to lie at the centre of mass.`,
          "Close a mesh of the body, or give it a solid with a volume.",
        );
      }
    }
    for (const [{ statement, type }, open] of opens)
      // What lies behind the end of the step is searched again by the next one.
      if (open < last && report.once(`open ${type} ${statement}`))
        report.tell(
          "undecided",
          [statement, open],
          type === "parts" ? "a pull that is proved to stay within what the tie bears" : "a centre that is proved to stay outside of what bounds no volume",
          type === "parts"
            ? `Behind second ${open} it is not proved that the tie of statement ${statement} holds between the seconds that were read.`
            : `Behind second ${open} it is not proved that the centre of the field of statement ${statement} stays outside of the solids of the body that bound no volume.`,
          type === "parts" ? "Give its ends movements that are known, or let it bear more." : "Close the meshes of the body, or give the field a movement that is known.",
          [],
          "warning",
        );
    if (last < way.end || gives !== null || left >= 0 || touch) isFree = false;
    // The normal was read at the end of a step that is now cut.
    if (last < way.end) stood = null;
    if (last > now) {
      if (estimated < 0 && (strained || stepped)) estimated = ways.length;
      ways.push(last === way.end ? way : { ...way, end: last });
      marks.push({ outside, sway: current.sway, support, ride, passed: passed.size > 0 ? [...passed] : NONE, holder, event });
      event = null;
      if (isFree) free = ways.length;
      extend(kind, holder >= 0 ? holder : ride >= 0 ? ride : support >= 0 ? support : null, last);
      const own: Float64Array = new Float64Array(STATE);
      way.read(last, own);
      now = last;
      state = ride < 0 && now < end && events ? pushBody(current, own, now, events.pushes(now)) : own;
    }
    if (now < end)
      for (const solid of [...held.keys()])
        if (solid !== touch?.solid && apart(readNow(solid)))
          held.delete(solid);

    if (gives !== null) {
      note({ type: "release", statement: gives });
      parted.push({ second: now, statement: gives });
      current = { ...current, outside: current.outside!.release(gives) };
      events = prepareFlightEvents(current.outside);
      continue;
    }
    if (left >= 0) {
      note(exit ? { type: "exit", touch: exit } : { type: "open" });
      passed.delete(left);
      exits.push({ second: now, solid: left });
      held.set(left, 0);
      continue;
    }
    if (!touch) {
      if (departs) {
        note({ type: "departure", solid: support });
        held.set(support, 0);
        [support, stood] = [-1, null];
      }
      continue;
    }

    note({ type: "touch", touch });
    ++count;
    const { solid } = touch;
    const { response, keeps } = solids[solid];
    // A body that is attached or held cannot answer another impact independently.
    if (!keeps || ride >= 0 || holder >= 0) return finish(tell(touch, null), path);
    need("mass");
    if (response === null) {
      touches.push(tell(touch, { x: 0, y: 0, z: 0 }));
      passed.add(solid);
      held.delete(solid);
      continue;
    }
    current = { ...current, sway: undefined };
    if (response === "sticks") {
      const own: Float64Array = new Float64Array(STATE);
      rideSolid(solids[solid], state, now, end).read(now, own);
      touches.push(
        tell(touch, {
          x: mass * (own[7] - state[7]),
          y: mass * (own[8] - state[8]),
          z: mass * (own[9] - state[9]),
        }),
      );
      [state, ride, support] = [own, solid, -1];
      continue;
    }
    if (ball === null) return finish(tell(touch, null));
    if (response.friction > 0) need("inertia");
    const bounced = bounceBall(current, state, touch);
    const stays: boolean = settles(touch, bounced.state, false);
    if (stays && support >= 0) return finish(tell(touch, null));
    const [x, y, z] = bounced.impulse;
    touches.push(tell(touch, { x, y, z }));
    ({ state } = bounced);
    if (stays) {
      [support, stood] = [solid, touch];
      held.delete(solid);
    } else leave(touch);
  }
  return finish(null);
}

/**
 * Dimensionless contact-event cap (`1000`, accommodating a `99%` restitution
 * ball's ~380 bounces from 1 m before settling). When exhausted, `walkFlight`
 * terminates the flight at the last contact and records an `"undecided"` finding.
 * Invariant under length, mass, and time unit rescaling.
 */
const TOUCHES: number = 1_000;

/** It goes through no solid. */
const NONE: readonly number[] = [];
