import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperSum } from "../clearance/upperSum";
import type { IDrift } from "./IDrift";
import type { IFlightWay } from "./IFlightWay";
import type { IFlown } from "./IFlown";
import { STATE } from "./STATE";

/**
 * Compare a contact and a release, or two competing releases. A release
 * has no impulse. Enclose every subset that can still be attached, then
 * prove that no remaining subset could have stayed below its limits.
 */
export function joinRelease(
  { ways, marks, first }: Pick<IFlown, "ways" | "marks" | "first">,
): {
  readonly marks: IFlown["marks"];
  readonly free: AutoMoviePhysicsInfluencePreparing.IReader;
  readonly released: (way: IFlightWay, second: number, gap: IDrift) => boolean;
} | null {
  const attached = marks[first]?.outside;
  const free = marks[marks.length - 1]?.outside;
  const last = ways[ways.length - 1];
  if (!attached || !free || attached === free || !last?.pace ||
      attached.pushes.length || free.pushes.length || free.limits.length) return null;
  const limits = attached.limits;
  if (!limits.length || limits.length > 2 || limits.some((limit) => limit.type !== "parts" || !limit.bound?.range)) return null;
  const left = new Set(limits.map(({ statement }) => statement));
  if (left.size !== limits.length) return null;
  let single: typeof attached | undefined;
  let hit = false;
  for (let index = first; index < marks.length; ++index) {
    const { event, outside, ride, passed } = marks[index]!;
    if (ride >= 0 || passed.length || !outside || outside.pushes.length) return null;
    if (event) {
      if (index === first || (event.type !== "touch" && event.type !== "release")) return null;
      if (event.type === "touch") {
        if (hit) return null;
        hit = true;
      }
      const statement = event.type === "release" ? event.statement : event.released;
      if (statement !== undefined && !left.delete(statement)) return null;
      if (event.type === "release" && event.also !== undefined && !left.delete(event.also)) return null;
    }
    if (outside.limits.length !== left.size || outside.limits.some(({ statement }) => !left.has(statement))) return null;
    if (left.size === 1) single = outside;
  }
  if (left.size || (!hit && limits.length === 1)) return null;
  // Four readers suffice for two ties. Each surviving law has its own
  // excess range, since releasing one can change how the other is loaded.
  const possible = [attached];
  if (limits.length === 2) {
    for (const { statement } of limits) {
      const one = single && single.limits[0]!.statement !== statement ? single : attached.release(statement);
      const other = one.limits[0];
      if (one.pushes.length || one.limits.length !== 1 || other?.type !== "parts" || !other.bound?.range ||
          !limits.some((limit) => limit.statement === other.statement && limit.statement !== statement)) return null;
      possible.push(one);
    }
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
