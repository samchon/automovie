import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperSum } from "../clearance/upperSum";
import type { IFlightWay } from "./IFlightWay";
import type { IFlown } from "./IFlown";
import { STATE } from "./STATE";
import { releaseCount } from "./releaseCount";

/**
 * Compare separated contacts and competing releases. A release
 * has no impulse. Enclose every subset that can still be attached, then
 * prove that no remaining subset could have stayed below its limits.
 */
export function joinRelease(
  { ways, marks, first }: Pick<IFlown, "ways" | "marks" | "first">,
): {
  readonly marks: IFlown["marks"];
  readonly free: AutoMoviePhysicsInfluencePreparing.IReader;
  readonly released: (way: IFlightWay, second: number, gap: AutoMoviePhysicsInfluencePreparing.IApart) => boolean;
} | null {
  const attached = marks[first]?.outside;
  const free = marks[marks.length - 1]?.outside;
  const last = ways[ways.length - 1];
  if (!attached || !free || attached === free || !last?.pace ||
      attached.pushes.length || free.pushes.length || free.limits.length) return null;
  const limits = attached.limits;
  // The number of distinct laws doubles per tie. Never exceed the
  // enclosure budget, even if many events coincide at a single time.
  const count = releaseCount(limits.length);
  if (!limits.length || !count || limits.some((limit) => limit.type !== "parts" || !limit.bound?.range)) return null;
  const bits = new Map(limits.map(({ statement }, index) => [statement, 1 << index]));
  if (bits.size !== limits.length) return null;
  type Reader = AutoMoviePhysicsInfluencePreparing.IReader;
  const mask = (reader: Reader): number => {
    let set = 0;
    for (const { statement, type, bound } of reader.limits) {
      const bit = bits.get(statement);
      if (!bit || (set & bit) || type !== "parts" || !bound?.range) return -1;
      set |= bit;
    }
    return set;
  };
  const saved = new Map<number, Reader>();
  let left = count - 1;
  for (let index = first; index < marks.length; ++index) {
    const { event, outside, ride, passed } = marks[index]!;
    if (ride >= 0 || passed.length || !outside || outside.pushes.length) return null;
    if (event) {
      if (index === first || (event.type !== "touch" && event.type !== "release")) return null;
      // Keep every touch as a boundary. boundCrossing must close each
      // window before the next one can start, even under the common load.
      const released = event.type === "release" ? [event.statement, ...(event.also ?? [])] : event.released ?? [];
      for (const statement of released) {
        const bit = bits.get(statement);
        if (!bit || !(left & bit)) return null;
        left ^= bit;
      }
    }
    if (saved.get(left) !== outside) {
      if (saved.has(left) || mask(outside) !== left) return null;
      saved.set(left, outside);
    }
  }
  if (left) return null;
  // Removing one statement from an already prepared superset gives
  // the same reader for every order that leaves this set attached.
  const possible: Reader[] = [];
  for (let set = count - 1; set > 0; --set) {
    let one = saved.get(set);
    if (!one) {
      const index = limits.findIndex((_, i) => !(set & (1 << i)));
      const parent = saved.get(set | (1 << index))!;
      one = parent.release(limits[index]!.statement);
      if (one.pushes.length || mask(one) !== set) return null;
      saved.set(set, one);
    }
    possible.push(one);
  }
  const bounds: NonNullable<AutoMoviePhysicsInfluencePreparing.IReader["enclosure"]>[] = [];
  const cuts = new Set<number>();
  for (const law of [...possible, free]) {
    const { changes, varies } = law.enclosure ?? law;
    if (!changes || !varies) return null;
    bounds.push({ changes, varies });
    for (const list of [law.jumps, changes.knots, varies.knots])
      for (const second of list) cuts.add(second);
  }
  const knots = [...cuts].sort((x, y) => x - y);
  type Change = AutoMoviePhysicsInfluencePreparing.IChange;
  const size = (one: Change): number => upperSum(one.terms[0] ?? Infinity, one.rest);
  // Use the attached reading as the reference throughout. An arbitrary
  // switch leaves a remainder no larger than the greater absolute load.
  const reader: AutoMoviePhysicsInfluencePreparing.IReader = {
    jumps: knots, pushes: [], limits: [], even: false,
    read: attached.read, release: attached.release,
    changes: { knots, read: (...args) => {
      let force = 0, moment = 0;
      for (const { changes } of bounds) {
        const by = changes.read(...args);
        force = Math.max(force, size(by.force));
        moment = Math.max(moment, size(by.moment));
      }
      return { force: { terms: [0, 0, 0], rest: force }, moment: { terms: [0, 0, 0], rest: moment } };
    } },
    varies: { knots, read: (...args) => {
      let force = 0, moment = 0;
      for (const { varies } of bounds) {
        const by = varies.read(...args);
        force = Math.max(force, by.force);
        moment = Math.max(moment, by.moment);
      }
      return { force, moment, driving: { force, moment } };
    } },
  };
  return {
    marks: marks.map((mark, index) => index < first ? mark : {
      ...mark, outside: reader, event: mark.event?.type === "release" ? null : mark.event,
    }),
    free,
    released: (way, second, gap) => {
      if (!way.pace) return false;
      const state = new Float64Array(STATE);
      way.read(second, state, "left");
      const pace = way.pace(second, second);
      return possible.every((law) => law.limits.some((limit) => {
        const least = limit.bound!.range!(second, second, state, pace, gap)[0];
        return least > 0 && least < Infinity;
      }));
    },
  };
}
