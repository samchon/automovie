import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseRule } from "./ILooseRule";
import { readEnd } from "./readEnd";

/** A push of one second, summed over the points of a pair of parts. */
interface IPush {
  /** Newton seconds. */
  readonly impulse: [number, number, number];

  /** Its places, each times the size of its push. */
  readonly moment: [number, number, number];

  /** Sum of the sizes. */
  size: number;
}

/**
 * List what happened, and the pairs that met without a statement.
 *
 * Of the many touches of two parts the first one is an event, and so is each impact of two
 * solids. What a touch hands over is what its first step does.
 */
export function collectEvents(
  one: ILooseCase,
  frames: readonly ILooseFrame[],
): Pick<AutoMoviePhysicsLooseSimulation.ISimulated, "events" | "assumed"> {
  const { cords, owners, holds, movers, solids, rigids, shifts } = one;
  const events: AutoMoviePhysicsLooseSimulation.IEvent[] = [];
  const assumed: AutoMoviePhysicsLooseSimulation.IAssumed[] = [];
  const met: Set<string> = new Set();
  const taken: Set<string> = new Set();
  function side({ mover, rigid, shift, points }: ILooseEnd): AutoMoviePhysicsLooseSimulation.IPart {
    if (points.length > 0) return cords[owners[points[0]]].part;
    return rigid >= 0 ? { body: rigids[rigid].body, link: shift >= 0 ? shifts[shift].link : rigids[rigid].link, loose: null } : { body: movers[mover].body, link: movers[mover].link, loose: null };
  }
  function keyOf(...parts: readonly AutoMoviePhysicsLooseSimulation.IPart[]): string {
    return parts.map(({ body, link, loose }) => `${body}/${link}/${loose}`).join(" ");
  }
  function assume(a: AutoMoviePhysicsLooseSimulation.IPart, b: AutoMoviePhysicsLooseSimulation.IPart, { statement, friction, sliding, restitution }: ILooseRule): void {
    if (statement >= 0 || taken.has(keyOf(a, b))) return;
    taken.add(keyOf(a, b));
    assumed.push({ a, b, friction, sliding, restitution });
  }
  function add(sum: IPush, force: readonly number[], place: readonly number[], share: number): void {
    const size: number = Math.sqrt(force[0] ** 2 + force[1] ** 2 + force[2] ** 2);
    for (let axis: number = 0; axis < 3; ++axis) {
      sum.impulse[axis] += share * force[axis];
      sum.moment[axis] += size * place[axis];
    }
    sum.size += size;
  }
  function tell(
    second: number, statement: number, a: AutoMoviePhysicsLooseSimulation.IPart, b: AutoMoviePhysicsLooseSimulation.IPart, { impulse, moment, size }: IPush, fallback: readonly number[],
  ): void {
    const [x, y, z]: readonly number[] = size > 0 ? moment.map((value) => value / size) : fallback;
    events.push({ second, statement, kind: "impact", a, b, point: { x, y, z }, impulse: { x: impulse[0], y: impulse[1], z: impulse[2] } });
  }

  // While everything rests the same steps stand for each frame, and nothing happens in them.
  for (const steps of new Set(frames.map((frame) => frame.steps)))
    for (const { second, length, touches, hits, strikes, parted, snapped, loosened, freed, state } of steps) {
      for (const { pair: { cord, solid, rule }, load: { point } } of touches) {
        const [a, b]: readonly AutoMoviePhysicsLooseSimulation.IPart[] = [cords[cord].part, solids[solid].part];
        const key: string = keyOf(a, b);
        if (met.has(key)) continue;
        met.add(key);
        const sum: IPush = { impulse: [0, 0, 0], moment: [0, 0, 0], size: 0 };
        for (const { pair, load } of touches) if (pair.cord === cord && keyOf(a, solids[pair.solid].part) === key) add(sum, load.force, load.point, length);
        tell(second, rule.statement, a, b, sum, point);
        // A cord does not rebound.
        assume(a, b, { ...rule, restitution: 0 });
      }

      const struck: Map<string, { readonly meet: ILooseMeet; readonly place: readonly number[]; readonly sum: IPush }> = new Map();
      function gather(meet: ILooseMeet, force: readonly number[], place: readonly number[], share: number): void {
        const key: string = keyOf(solids[meet.a].part, solids[meet.b].part);
        const own = struck.get(key) ?? { meet, place, sum: { impulse: [0, 0, 0], moment: [0, 0, 0], size: 0 } };
        struck.set(key, own);
        add(own.sum, force, place, share);
      }
      for (const { meet, impulse, place } of strikes) gather(meet, impulse, place, 1);
      const hard: ReadonlySet<string> = new Set(struck.keys());
      for (const { meet, force, place } of hits) {
        const key: string = keyOf(solids[meet.a].part, solids[meet.b].part);
        // What two solids do in an impact is known. Else the first touch tells what it hands over.
        if (!hard.has(key) && !met.has(key)) gather(meet, force.map((value) => -value), place, length);
      }
      for (const [key, { meet: { a, b, rule }, place, sum }] of struck) {
        met.add(key);
        tell(second, rule.statement, solids[a].part, solids[b].part, sum, place);
        assume(solids[a].part, solids[b].part, rule);
      }

      const none = { x: 0, y: 0, z: 0 };
      for (const hold of parted) {
        const { statement, a, b } = holds[hold];
        const [x, y, z] = readEnd(one, a, state.places, state.rigids, second).place;
        events.push({ second, statement, kind: "parted", a: side(a), b: side(b), point: { x, y, z }, impulse: none });
      }
      for (const { statement, rigid } of snapped) {
        const { body, link } = rigids[rigid];
        const [x, y, z] = state.rigids.subarray(STATE * rigid, STATE * rigid + 3);
        events.push({ second, statement, kind: "parted", a: { body, link, loose: null }, b: null, point: { x, y, z }, impulse: none });
      }
      for (const { cord, solid, statement } of loosened) {
        const [x, y, z] = touches.find(({ pair }) => pair.cord === cord && pair.solid === solid)!.load.point;
        events.push({ second, statement, kind: "parted", a: cords[cord].part, b: solids[solid].part, point: { x, y, z }, impulse: none });
      }
      for (const meet of freed) {
        const [x, y, z] = hits.find((hit) => hit.meet === meet)!.place;
        events.push({ second, statement: meet.rule.statement, kind: "parted", a: solids[meet.a].part, b: solids[meet.b].part, point: { x, y, z }, impulse: none });
      }
    }
  return { events, assumed };
}
