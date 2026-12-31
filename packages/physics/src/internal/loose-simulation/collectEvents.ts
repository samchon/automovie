import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { SAME } from "./SAME";
import { collectLaps } from "./collectLaps";
import { leavesOf } from "./leavesOf";
import { readEnd } from "./readEnd";
import { readRigidFrame } from "./readRigidFrame";

/**
 * List what happened, and the pairs that met without a statement.
 *
 * Sum strikes over all solids of each ordered part pair in the step.
 * Without a strike, the first touch reports the force integrated over
 * that step. A part that comes apart is on both sides of its event.
 */
export function collectEvents(
  one: ILooseCase,
  frames: readonly ILooseFrame[],
  storage?: ILooseWorkspace,
): Pick<AutoMoviePhysicsLooseSimulation.ISimulated, "events" | "assumed"> {
  const { matters, movers, solids, rigids, shifts } = one;
  const events: AutoMoviePhysicsLooseSimulation.IEvent[] = [];
  const assumed: AutoMoviePhysicsLooseSimulation.IAssumed[] = [];
  const met: Set<number> = new Set();
  const taken: Map<number, IAssumedRule[]> = new Map();
  const stride: number = Math.max(1, matters.length + solids.length);
  const partIds: Map<number, Map<number | null, Map<number | null, number>>> = new Map();
  let nextPartId: number = 0;
  let matterParts: (AutoMoviePhysicsLooseSimulation.IPart | undefined)[] | null = null;
  let matterPartIds: Int32Array | null = null;
  let solidParts: (AutoMoviePhysicsLooseSimulation.IPart | undefined)[] | null = null;
  let solidPartIds: Int32Array | null = null;
  function internPart(part: AutoMoviePhysicsLooseSimulation.IPart): number {
    const body: number = part.body;
    const link: number | null = part.link;
    const loose: number | null = part.loose;
    let byLink = partIds.get(body);
    if (!byLink) {
      byLink = new Map();
      partIds.set(body, byLink);
    }
    let byLoose = byLink.get(link);
    if (!byLoose) {
      byLoose = new Map();
      byLink.set(link, byLoose);
    }
    let id: number | undefined = byLoose.get(loose);
    if (id === undefined) {
      id = nextPartId++;
      byLoose.set(loose, id);
    }
    return id;
  }
  function matterId(cord: number): number {
    if (!matterPartIds) {
      storage?.bytes(matters.length * Int32Array.BYTES_PER_ELEMENT);
      matterPartIds = new Int32Array(matters.length).fill(-1);
      matterParts = new Array(matters.length);
    }
    let id: number = matterPartIds[cord]!;
    if (id < 0) {
      const part: AutoMoviePhysicsLooseSimulation.IPart = matters[cord]!.part;
      matterParts![cord] = part;
      id = internPart(part);
      matterPartIds[cord] = id;
    }
    return id;
  }
  function solidId(solid: number): number {
    if (!solidPartIds) {
      storage?.bytes(solids.length * Int32Array.BYTES_PER_ELEMENT);
      solidPartIds = new Int32Array(solids.length).fill(-1);
      solidParts = new Array(solids.length);
    }
    let id: number = solidPartIds[solid]!;
    if (id < 0) {
      const part: AutoMoviePhysicsLooseSimulation.IPart = solids[solid]!.part;
      solidParts![solid] = part;
      id = internPart(part);
      solidPartIds[solid] = id;
    }
    return id;
  }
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
  function assume(
    pairKey: number,
    a: AutoMoviePhysicsLooseSimulation.IPart,
    b: AutoMoviePhysicsLooseSimulation.IPart,
    { statement, friction, sliding, restitution }: ILooseRule,
  ): void {
    if (statement >= 0) return;
    const list: IAssumedRule[] | undefined = taken.get(pairKey);
    if (list) {
      for (let i: number = 0; i < list.length; ++i) {
        const prev: IAssumedRule = list[i]!;
        if (
          prev.friction === friction &&
          prev.sliding === sliding &&
          prev.restitution === restitution
        )
          return;
      }
      list.push({ friction, sliding, restitution });
    } else {
      taken.set(pairKey, [{ friction, sliding, restitution }]);
    }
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
      if (touches.length > 0) {
        one.work?.debit("operations", touches.length);
        const stepTouches: Map<number, {
          readonly metKey: number;
          readonly a: AutoMoviePhysicsLooseSimulation.IPart;
          readonly b: AutoMoviePhysicsLooseSimulation.IPart;
          readonly statement: number;
          readonly first: IPoint;
          readonly sum: IPush;
        }> = new Map();
        for (let i: number = 0; i < touches.length; ++i) {
          const { pair: { cord, solid, rule }, load, normal, approach } = touches[i]!;
          const idA: number = matterId(cord);
          const idB: number = solidId(solid);
          const a: AutoMoviePhysicsLooseSimulation.IPart = matterParts![cord]!;
          const b: AutoMoviePhysicsLooseSimulation.IPart = solidParts![solid]!;
          const pairKey: number = idA * stride + idB;
          assume(pairKey, a, b, rule);
          if (met.has(pairKey)) continue;
          const groupKey: number = cord * stride + idB;
          let group = stepTouches.get(groupKey);
          if (!group) {
            group = {
              metKey: pairKey,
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
      }

      if (strikes.length > 0 || hits.length > 0) {
        one.work?.debit("operations", strikes.length + hits.length);
        const struck: Map<number, {
          readonly meet: ILooseMeet;
          readonly a: AutoMoviePhysicsLooseSimulation.IPart;
          readonly b: AutoMoviePhysicsLooseSimulation.IPart;
          readonly first: IPoint;
          readonly sum: IPush;
        }> = new Map();
        const gather = (
          meet: ILooseMeet,
          pairKey: number,
          a: AutoMoviePhysicsLooseSimulation.IPart,
          b: AutoMoviePhysicsLooseSimulation.IPart,
          force: readonly number[],
          first: IPoint,
          share: number,
        ): void => {
          let own = struck.get(pairKey);
          if (!own) {
            own = { meet, a, b, first, sum: createPush() };
            struck.set(pairKey, own);
          }
          add(own.sum, force, first, share);
        };
        for (let i: number = 0; i < strikes.length; ++i) {
          const { meet, impulse, place, normal, approach } = strikes[i]!;
          const idA: number = solidId(meet.a);
          const idB: number = solidId(meet.b);
          gather(
            meet,
            idA * stride + idB,
            solidParts![meet.a]!,
            solidParts![meet.b]!,
            impulse,
            { place, normal, approach },
            1,
          );
        }
        const hard: ReadonlySet<number> = new Set(struck.keys());
        for (let i: number = 0; i < hits.length; ++i) {
          const { meet, force, place, normal, approach } = hits[i]!;
          const idA: number = solidId(meet.a);
          const idB: number = solidId(meet.b);
          const pairKey: number = idA * stride + idB;
          const a: AutoMoviePhysicsLooseSimulation.IPart = solidParts![meet.a]!;
          const b: AutoMoviePhysicsLooseSimulation.IPart = solidParts![meet.b]!;
          assume(pairKey, a, b, meet.rule);
          // What two solids do in an impact is known. Else the first touch tells what it hands over.
          if (!hard.has(pairKey) && !met.has(pairKey))
            gather(meet, pairKey, a, b, [-force[0]!, -force[1]!, -force[2]!], { place, normal, approach }, length);
        }
        for (const [pairKey, { meet: { rule }, a, b, first, sum }] of struck) {
          met.add(pairKey);
          tell(second, rule.statement, a, b, sum, first);
          assume(pairKey, a, b, rule);
        }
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
          "left",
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
      // The first hit of each pair that came free tells where it did.
      const hitAt: Map<ILooseMeet, readonly number[]> = new Map();
      if (freed.length > 0)
        for (const { meet, place } of hits)
          if (!hitAt.has(meet)) hitAt.set(meet, place);
      for (const meet of freed) {
        const [x, y, z] = hitAt.get(meet)!;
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

/** Unstated material triple recorded per ordered part pair. */
interface IAssumedRule {
  readonly friction: number;
  readonly sliding: number;
  readonly restitution: number;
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
