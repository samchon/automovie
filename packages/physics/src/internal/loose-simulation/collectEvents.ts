import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseRule } from "./ILooseRule";
import { SAME } from "./SAME";
import { collectLaps } from "./collectLaps";
import { leavesOf } from "./leavesOf";
import { readEnd } from "./readEnd";
import { readRigidFrame } from "./readRigidFrame";

/**
 * List what happened, and the pairs that met without a statement.
 *
 * Of the many touches of two parts the first one is an event, and so is each impact of two
 * solids. What a touch hands over is what its first step does. A part that comes apart is on both sides of its event.
 */
export function collectEvents(
  one: ILooseCase,
  frames: readonly ILooseFrame[],
): Pick<AutoMoviePhysicsLooseSimulation.ISimulated, "events" | "assumed"> {
  const { matters, movers, solids, rigids, shifts } = one;
  const events: AutoMoviePhysicsLooseSimulation.IEvent[] = [];
  const assumed: AutoMoviePhysicsLooseSimulation.IAssumed[] = [];
  const met: Set<string> = new Set();
  const taken: Set<string> = new Set();
  /** The part at an end. Of an end that several parts make the first one stands for all. */
  function side(
    { owners }: ILooseCase,
    end: ILooseEnd,
  ): AutoMoviePhysicsLooseSimulation.IPart {
    const [{ mover, rigid, shift, points }]: readonly ILooseEnd[] = leavesOf(
      end,
      true,
    );
    return points.length > 0
      ? matters[owners[points[0]]].part
      : carrierOf(rigid, mover, shift);
  }
  /** The link that a rigid body or something that leads stands for. */
  function carrierOf(
    rigid: number,
    mover: number,
    shift: number,
  ): AutoMoviePhysicsLooseSimulation.IPart {
    return rigid >= 0
      ? {
          body: rigids[rigid].body,
          link: shift >= 0 ? shifts[shift].link : rigids[rigid].link,
          loose: null,
        }
      : { body: movers[mover].body, link: movers[mover].link, loose: null };
  }
  function keyOf(
    ...parts: readonly AutoMoviePhysicsLooseSimulation.IPart[]
  ): string {
    return parts.map(({ body, link, loose }) => `${body}/${link}/${loose}`).join(
      " ",
    );
  }
  function assume(
    a: AutoMoviePhysicsLooseSimulation.IPart,
    b: AutoMoviePhysicsLooseSimulation.IPart,
    { statement, friction, sliding, restitution }: ILooseRule,
  ): void {
    if (statement >= 0) return;
    const numbers: string = `${keyOf(a, b)} ${friction}/${sliding}/${restitution}`;
    if (taken.has(numbers)) return;
    taken.add(numbers);
    assumed.push({ a, b, friction, sliding, restitution });
  }
  function add(
    sum: IPush,
    force: readonly number[],
    { place, normal, approach }: IPoint,
    share: number,
  ): void {
    const size: number = Math.sqrt(
      force[0] * force[0] + force[1] * force[1] + force[2] * force[2],
    );
    for (let axis: number = 0; axis < 3; ++axis) {
      sum.impulse[axis] += share * force[axis];
      sum.moment[axis] += size * place[axis];
      sum.normal[axis] += size * normal[axis];
      sum.approach[axis] += size * approach[axis];
    }
    sum.size += size;
  }
  function tell(
    second: number, statement: number, a: AutoMoviePhysicsLooseSimulation.IPart, b: AutoMoviePhysicsLooseSimulation.IPart, { impulse, moment, normal, approach, size }: IPush, first: IPoint,
  ): void {
    const [x, y, z]: readonly number[] = size > 0
      ? moment.map((value) => value / size)
      : first.place;
    const goes: readonly number[] = size > 0
      ? approach.map((value) => value / size)
      : first.approach;
    // What goes in without a surface, or from two sides alike, does so in the direction in which it moves.
    const [u, v, w]: readonly number[] = [normal, first.normal, goes].map(unitOf).find((
      one,
    ) => one !== null) ??
      [0, 0, 0];
    events.push({
      second,
      statement,
      kind: "impact",
      a,
      b,
      point: { x, y, z },
      impulse: { x: impulse[0], y: impulse[1], z: impulse[2] },
      normal: u === 0 && v === 0 && w === 0 ? null : { x: u, y: v, z: w },
      speed: Math.max(0, u * goes[0] + v * goes[1] + w * goes[2]),
    });
  }

  const none = { impulse: { x: 0, y: 0, z: 0 }, normal: null, speed: null };
  for (const { cuts } of frames)
    for (const { second, matter, statement, place: [x, y, z] } of cuts)
      events.push({ second, statement, kind: "parted", a: matters[matter].part, b: matters[matter].part, point: { x, y, z }, ...none });
  // While everything rests the same steps stand for each frame, and nothing happens in them.
  for (
    const [steps, cases] of
    new Map(frames.map((frame) => [frame.steps, frame.cases]))
  )
    for (
      const [at, { second, length, touches, hits, strikes, parted, dropped, snapped, loosened, freed, state }] of
      steps.entries()
    ) {
      const stepTouches: Map<string, {
        readonly metKey: string;
        readonly a: AutoMoviePhysicsLooseSimulation.IPart;
        readonly b: AutoMoviePhysicsLooseSimulation.IPart;
        readonly statement: number;
        readonly first: IPoint;
        readonly sum: IPush;
      }> = new Map();
      for (let i: number = 0; i < touches.length; ++i) {
        const { pair: { cord, solid, rule }, load, normal, approach } = touches[i]!;
        const a: AutoMoviePhysicsLooseSimulation.IPart = matters[cord]!.part;
        const b: AutoMoviePhysicsLooseSimulation.IPart = solids[solid]!.part;
        const key: string = keyOf(a, b);
        assume(a, b, rule);
        if (met.has(key)) continue;
        const groupKey: string = `${cord}\0${key}`;
        let group = stepTouches.get(groupKey);
        if (!group) {
          group = {
            metKey: key,
            a,
            b,
            statement: rule.statement,
            first: { place: load.point, normal, approach },
            sum: createPush(),
          };
          stepTouches.set(groupKey, group);
        }
        add(group.sum, load.force, { place: load.point, normal, approach }, length);
      }
      for (const { metKey, a, b, statement, first, sum } of stepTouches.values()) {
        if (met.has(metKey)) continue;
        met.add(metKey);
        tell(second, statement, a, b, sum, first);
      }

      const struck: Map<string, { readonly meet: ILooseMeet; readonly first: IPoint; readonly sum: IPush }> = new Map();
      function gather(
        meet: ILooseMeet,
        force: readonly number[],
        first: IPoint,
        share: number,
      ): void {
      const key: string = keyOf(solids[meet.a].part, solids[meet.b].part);
      const own = struck.get(key) ?? { meet, first, sum: createPush() };
      struck.set(key, own);
      add(own.sum, force, first, share);
    }
      for (const { meet, impulse, ...own } of strikes)
        gather(meet, impulse, own, 1);
      const hard: ReadonlySet<string> = new Set(struck.keys());
      for (const { meet, force, place, normal, approach } of hits) {
        const key: string = keyOf(solids[meet.a].part, solids[meet.b].part);
        assume(solids[meet.a].part, solids[meet.b].part, meet.rule);
        // What two solids do in an impact is known. Else the first touch tells what it hands over.
        if (!hard.has(key) && !met.has(key))
          gather(meet, force.map((value) => -value), { place, normal, approach }, length);
      }
      for (const [key, { meet: { a, b, rule }, first, sum }] of struck) {
        met.add(key);
        tell(
          second,
          rule.statement,
          solids[a].part,
          solids[b].part,
          sum,
          first,
        );
        assume(solids[a].part, solids[b].part, rule);
      }

      for (const hold of parted) {
        const own: ILooseCase = cases[at];
        const { statement, a, b } = own.holds[hold];
        const [x, y, z] = readEnd(
          own,
          a,
          state.places,
          state.rigids,
          second,
        ).place;
        events.push({
          second,
          statement,
          kind: "parted",
          a: side(own, a),
          b: side(own, b),
          point: { x, y, z },
          ...none,
        });
      }
      for (const joint of dropped) {
        const { child, parent, mover, shift } = one.joints[joint];
        const [x, y, z] = readRigidFrame(
          one,
          state.rigids,
          child,
          second,
          -1,
          "left",
        );
        events.push({
          second,
          // Without a cut it was the pull that parted it.
          statement:
            one.unlinks.find(
              (own) => own.joint === joint && own.second <= second + SAME,
            )?.statement ?? -1,
          kind: "parted",
          a: carrierOf(child, -1, -1),
          b: carrierOf(parent, mover, shift),
          point: { x, y, z },
          ...none,
        });
      }
      for (const { statement, rigid } of snapped) {
        const { body, link } = rigids[rigid];
        const [x, y, z] = state.rigids.subarray(
          STATE * rigid,
          STATE * rigid + 3,
        );
        events.push({
          second,
          statement,
          kind: "parted",
          a: { body, link, loose: null },
          b: null,
          point: { x, y, z },
          ...none,
        });
      }
      for (const { cord, solid, statement, place: [x, y, z] } of loosened)
        events.push({ second, statement, kind: "parted", a: matters[cord].part, b: solids[solid].part, point: { x, y, z }, ...none });
      for (const meet of freed) {
        const [x, y, z] = hits.find((hit) => hit.meet === meet)!.place;
        events.push({
          second,
          statement: meet.rule.statement,
          kind: "parted",
          a: solids[meet.a].part,
          b: solids[meet.b].part,
          point: { x, y, z },
          ...none,
        });
      }
    }
  const laps = collectLaps(one, frames);
  return {
    events: [...events, ...laps.events].sort((a, b) => a.second - b.second),
    assumed: [...assumed, ...laps.assumed],
  };
}

/** A push of one second, summed over the points of a pair of parts. */
interface IPush {
  /** Newton seconds. */
  readonly impulse: [number, number, number];

  /** Its places, each times the size of its push. */
  readonly moment: [number, number, number];

  /** The directions from the first side to the second in the same way. */
  readonly normal: [number, number, number];

  /** The speeds of the first against the second in the same way. */
  readonly approach: [number, number, number];

  /** Sum of the sizes. */
  size: number;
}

/** What is known of a touch at one point. */
interface IPoint {
  readonly place: readonly [number, number, number];
  readonly normal: readonly [number, number, number];
  readonly approach: readonly [number, number, number];
}

function createPush(): IPush {
  return {
    impulse: [0, 0, 0],
    moment: [0, 0, 0],
    normal: [0, 0, 0],
    approach: [0, 0, 0],
    size: 0,
  };
}

/** A direction as a unit vector, or `null` for none. */
function unitOf([x, y, z]: readonly number[]): readonly number[] | null {
  const size: number = Math.sqrt(x * x + y * y + z * z);
  return size > 0 ? [x / size, y / size, z / size] : null;
}
