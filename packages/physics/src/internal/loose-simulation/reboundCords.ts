import { STATE } from "../free-flight/STATE";
import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseLapTouch } from "./ILooseLapTouch";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import type { ILooseTouch } from "./ILooseTouch";
import { RISES } from "./RISES";
import { addBlock } from "./addBlock";
import { addDiagonal } from "./addDiagonal";
import { addMoves } from "./addMoves";
import { addRow } from "./addRow";
import { eliminateBlocks } from "./eliminateBlocks";
import { gripEnd } from "./gripEnd";
import { isSoft } from "./isSoft";
import { leavesOf } from "./leavesOf";
import { listAnswering } from "./listAnswering";
import { listCouplings } from "./listCouplings";
import { loadEnd } from "./loadEnd";
import { readFoot } from "./readFoot";
import { readGrips } from "./readGrips";
import { readHold } from "./readHold";
import { readMomenta } from "./readMomenta";
import { readMomentum } from "./readMomentum";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { readRows } from "./readRows";
import { readSpeed } from "./readSpeed";
import type { IPreparedRigidYield } from "./IPreparedRigidYield";
import { prepareRigidYield } from "./prepareRigidYield";
import { yieldFromPrepared } from "./yieldFromPrepared";

/**
 * Let cords rebound from what is firm, behind the step in which they met it.
 *
 * The step itself takes the whole closing speed away, as an impact without a rebound does. Then every touch
 * that began in it parts with its share of that speed, all of them in one system: a mass at each point, a
 * piece that is firm keeps its length, what holds a point keeps holding it, and a touch that only bears
 * is pressed no deeper. A piece that gives way passes nothing on at once, because its strain needs a time. A
 * rebound that would not rise by what is seen is none.
 *
 * A rigid body gets the opposite momentum. What joins it to others passes that on in the next step. A side
 * that does not answer goes on as it did, and the other one alone parts with all of that speed.
 *
 * @param step The step, with everything that touches at its end.
 * @returns `null` when nothing rebounds.
 * @reference Müller, Macklin, Chentanez, Jeschke and Kim, Detailed rigid body simulation with extended
 *   position based dynamics, Comput. Graph. Forum 39, 2020, section 3.6: the restitution as a change of
 *   the speeds behind the step, from the closing speed before it, and none for slow ones.
 */
export function reboundCords(
  one: ILooseCase,
  span: ILooseSpan,
  { state, touches, laps, second, length }: { readonly state: ILooseState; readonly touches: readonly ILooseTouch[]; readonly laps: readonly ILooseLapTouch[]; readonly second: number; readonly length: number },
): IRebound | null {
  const { props: { gravity }, masses, pieces, gives, cords, solids, owners, carriers, movers, rigids, holds, ties, distance } = one;
  const weight: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  const { places, speeds, rigids: states } = state;
  /** The speed with which a touch parts, or `null` when it does not rebound. */
  function wantedOf(
    { restitution, ...rule }: ILooseTouch["pair"]["rule"],
    strikes: boolean,
    normal: readonly number[],
    approach: readonly number[],
  ): number | null {
    if (!strikes || rule.kind !== "meets" || isSoft(rule)) return null;
    const parts: number = restitution *
      (normal[0] * approach[0] +
      normal[1] * approach[1] +
      normal[2] * approach[2]);
    return parts > 0 && parts * parts > 2 * weight * RISES * distance
      ? parts
      : null;
  }
  const wanted: readonly (number | null)[] = [
    ...touches.map(({ pair: { rule }, strikes, normal, approach }) => wantedOf(rule, strikes, normal, approach)),
    ...laps.map(({ pair: { cross: { rule } }, strikes, normal, approach }) => wantedOf(rule, strikes, normal, approach)),
  ];
  if (wanted.every((value) => value === null)) return null;

  const system: ILooseSystem = span.arrange(
    listCouplings(
      one,
      touches.map(({ pair }) => pair),
      [],
      laps.map(({ pair }) => pair),
    ),
  );
  const { elimination: { starts, sizes } } = system;
  const frames: readonly Float64Array[] = solids.map((
    { rigid, shift },
    solid,
  ) =>
    (rigid < 0 ? readMover(movers[carriers[solid]], null, second, "left") : readRigidFrame(one, states, rigid, second, shift, "left")));
  const yieldCache: Map<number, IPreparedRigidYield> = new Map();
  function armOf(
    rigid: number,
    place: readonly number[],
  ): readonly [number, number, number] {
    return [
      place[0] - states[STATE * rigid],
      place[1] - states[STATE * rigid + 1],
      place[2] - states[STATE * rigid + 2],
    ];
  }
  /** @param light How easily a rigid body goes that answers without any point, one over kilograms. */
  function stopOf(
    grips: readonly ILooseGrip[],
    still: ILooseRule["still"],
    up: readonly number[],
    speed: readonly number[],
    own: number | null,
    light: number,
  ): IStop {
    const pushed: readonly ILooseGrip[] = listAnswering(grips, still);
    const lightness: number = light +
      pushed.reduce((
      sum,
      { node, point, share },
    ) => sum + (node < 0 || point < 0 ? 0 : (share * share) / masses[point]), 0);
    return {
      grips,
      pushed,
      up,
      parts: up[0] * speed[0] + up[1] * speed[1] + up[2] * speed[2],
      wanted: own,
      stiffness: lightness > 0 ? STIFF / lightness : 0,
    };
  }
  function goesOf(
    points: readonly number[],
    shares: readonly number[],
  ): readonly number[] {
    return [0, 1, 2].map((axis) =>
      points.reduce(
        (sum, point, k) => sum + shares[k] * speeds[3 * point + axis],
        0,
      ),
    );
  }
  const stops: readonly IStop[] = [
    ...touches.map((
      { pair: { points, solid, cord, rule: { still } }, normal, load: { point: place } },
      index,
    ): IStop => {
      const up: readonly number[] = normal.map((value) => -value);
      let shares: readonly number[] = [1];
      if (points.length > 1) {
        const [a, b]: readonly number[] = points;
        const way: readonly number[] = [0, 1, 2].map((axis) => places[3 * b + axis] - places[3 * a + axis]);
        const along: number = way.reduce((sum, value, axis) => sum + value * (place[axis] + cords[cord].radius * up[axis] - places[3 * a + axis]), 0);
        const share: number = Math.min(1, Math.max(0, along / way.reduce((
          sum,
          value,
        ) => sum + value * value, 0)));
        shares = [1 - share, share];
      }
      const { rigid } = solids[solid]!;
      const grips: ILooseGrip[] = points.map((point, k) => ({ node: system.points[point], point, share: shares[k], arm: null }));
      if (rigid >= 0)
        grips.push({ node: system.rigids[rigid], point: -1, share: -1, arm: armOf(rigid, place) });
      const [goes, other]: readonly (readonly number[])[] = [goesOf(points, shares), readSpeed(frames[solid]!, place)];
      let light: number = 0;
      if (still === 0) {
        let prepared: IPreparedRigidYield | undefined = yieldCache.get(rigid);
        if (prepared === undefined) {
          prepared = prepareRigidYield(
            rigids[rigid]!,
            states.subarray(STATE * rigid, STATE * (rigid + 1)),
            second,
          );
          yieldCache.set(rigid, prepared);
        }
        light = yieldFromPrepared(prepared, place, up);
      }
      return stopOf(grips, still, up, goes.map((value, axis) => value - other[axis]!), wanted[index]!, light);
    }),
    ...laps.map((
      { pair: { a, b, cross: { first, rule: { still } } }, feet },
      index,
    ): IStop => {
      const { points, shares, up } = readFoot(one, a, b, places, feet);
      const other: ILooseRule["still"] = still === null || owners[points[0]] === first ? still : still === 0 ? 1 : 0;
      return stopOf(points.map((point, k) => ({ node: system.points[point], point, share: shares[k], arm: null })), other, up, goesOf(points, shares), wanted[touches.length + index], 0);
    }),
  ];

  /** Rows of the holds with an end on a point, as the directions that they hold. Behind the three numbers of a way stand those of a turn. */
  const held = holds.flatMap((
    { statement, a, b, over, directions, turns, rows },
    hold,
  ) => {
    // The length of a way is a bound, and stops nothing at once either.
    if (
      system.holds[hold] < 0 || over || [a, b].flatMap((end) => leavesOf(end, true)).every((
      { points },
    ) => points.length === 0)
    )
      return [];
    const { near, far, lever, across } = readHold(one, holds[hold], places, states, second);
    const ways: (readonly number[] | null)[] = Array.from({ length: directions.length / 3 }, (
      _,
      row,
    ) => {
      const own = { x: directions[3 * row], y: directions[3 * row + 1], z: directions[3 * row + 2] };
      return [...(far.frame ? turnVector(far.frame, own, 1) : [own.x, own.y, own.z]), 0, 0, 0];
    });
    if (turns)
      ways.push(...[[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis) => [0, 0, 0, ...across(axis)]));
    ways.push(...readRows(rows, near, far, second).map(({ way, state: acts }) => (acts === "held" ? [...way.slice(0, 3), ...across(way.slice(3))] : null)));
    const grips: readonly ILooseGrip[] = [...gripEnd(one, system, a, 1, near.place, places, states, second).grips, ...gripEnd(one, system, b, -1, near.place, places, states, second).grips];
    return [{ statement, a, b, node: system.holds[hold], place: near.place, ways, lever, grips }];
  });
  const give: number = 1 /
    (STIFF *
    masses.reduce((sum, mass) => sum + mass, 0));

  /** Find by how much every speed changes when some of the touches stop. */
  function solve(active: ReadonlySet<IStop>): boolean {
    system.values.fill(0);
    system.right.fill(0);
    system.forces.fill(0);
    for (const [point, node] of system.points.entries())
      addBlock(system, node, node, [1, 0, 0, 0, 1, 0, 0, 0, 1], masses[point]);
    for (const [number, node] of system.rigids.entries()) {
      const { inertia: [xx, yy, zz, yz, zx, xy] } = readMomentum(
        rigids[number],
        states.subarray(STATE * number, STATE * (number + 1)),
        second,
      );
      const { mass } = rigids[number];
      addBlock(
        system,
        node,
        node,
        [
          mass,
          0,
          0,
          0,
          0,
          0,
          0,
          mass,
          0,
          0,
          0,
          0,
          0,
          0,
          mass,
          0,
          0,
          0,
          0,
          0,
          0,
          xx,
          xy,
          zx,
          0,
          0,
          0,
          xy,
          yy,
          yz,
          0,
          0,
          0,
          zx,
          yz,
          zz,
        ],
        1,
      );
    }
    for (const [piece, node] of system.pulls.entries()) {
      if (node < 0) continue;
      if (gives[piece] > 0) {
        addDiagonal(system, node, 0);
        continue;
      }
      const [a, b]: [number, number] = [
        pieces[2 * piece],
        pieces[2 * piece + 1],
      ];
      const way: readonly number[] = [0, 1, 2].map(
        (axis) => places[3 * b + axis] - places[3 * a + axis],
      );
      const long: number = Math.sqrt(
        way[0] * way[0] + way[1] * way[1] + way[2] * way[2],
      );
      addMoves(
        system,
        [
          {
            node: system.points[a],
            point: a,
            numbers: way.map((value) => -value / long),
          },
          {
            node: system.points[b],
            point: b,
            numbers: way.map((value) => value / long),
          },
        ],
        0,
        0,
        { node, row: 0, miss: 0, give },
      );
    }
    const kept: ReadonlySet<number> = new Set(held.map(({ node }) => node));
    for (
      const node of
      [...system.twists, ...system.joints, ...system.relations, ...system.holds]
    )
      if (node >= 0 && !kept.has(node))
        for (
        let row: number = 0;
        row < sizes[node];
        ++row
      )
        addDiagonal(system, node, row);
    for (const { node, ways, grips, lever } of held)
      for (const [row, way] of ways.entries())
        if (way)
          addRow(system, grips, way, 0, 0, { node, row, miss: 0, give: way[0] === 0 && way[1] === 0 && way[2] === 0 ? give / (lever * lever) : give });
        else addDiagonal(system, node, row);
    for (const { grips, pushed, up, parts, wanted: own, stiffness } of active)
      addMoves(system, readGrips(grips, [...up, 0, 0, 0]), stiffness * (parts - (own ?? 0)), stiffness, null, readGrips(pushed, [...up, 0, 0, 0]));
    for (const [point, node] of system.points.entries())
      if (node >= 0)
        for (let axis: number = 0; axis < 3; ++axis)
        system.right[starts[node] +
        axis] += system.forces[3 * point +
        axis];
    return eliminateBlocks(
      system.elimination,
      system.values,
      system.right,
      system.scratch,
    );
  }
  /** Metres per second by which a touch parts faster than before. */
  function changeOf({ grips, up }: IStop): number {
    return readGrips(grips, [...up, 0, 0, 0]).reduce(
      (sum, { node, numbers }) => sum + (node < 0 ? 0 : numbers.reduce((
        own,
        value,
        k,
      ) => own + value * system.right[starts[node] + k], 0)),
      0,
    );
  }
  // What bears is asked for only once the others press it, and then stays in.
  const active: Set<IStop> = new Set(
    stops.filter((stop) => stop.wanted !== null && stop.stiffness > 0),
  );
  for (let size: number = -1; size !== active.size;) {
    size = active.size;
    if (!solve(active)) return null;
    for (const stop of stops)
      if (
      stop.stiffness > 0 &&
      changeOf(stop) < 0 &&
      stop.parts + changeOf(stop) < -1 / STIFF
    )
      active.add(stop);
  }

  const after: Float64Array = speeds.slice();
  for (const [point, node] of system.points.entries())
    if (node >= 0)
    for (
    let axis: number = 0;
    axis < 3;
    ++axis
  )
    after[3 * point +
    axis] += system.right[starts[node] +
    axis];
  const turned: Float64Array = states.slice();
  for (const [number, node] of system.rigids.entries())
    for (
    let k: number = 0;
    k < 6;
    ++k
  )
    turned[STATE * number +
    7 +
    k] += system.right[starts[node] +
    k];
  /** Newton seconds with which each touch parts both. */
  const impulses: readonly number[] = stops.map((stop) => (active.has(stop)
    ? Math.max(
        0,
        stop.stiffness * ((stop.wanted ?? 0) - stop.parts - changeOf(stop)),
      )
    : 0));
  const pushes: ILooseLoad[] = [];
  for (
    const [index, { pair: { solid, rule: { statement, still } }, normal: [x, y, z], load: { point } }] of
    touches.entries()
  )
    if (impulses[index] > 0 && still !== 1)
      pushes.push({ statement, mover: carriers[solid], rigid: solids[solid].rigid, force: [impulses[index] * x, impulses[index] * y, impulses[index] * z], point });
  for (const { statement, a, b, node, place, ways } of held) {
    const force: readonly number[] = [0, 1, 2, 3, 4, 5].map((axis) =>
      ways.reduce(
        (sum, way, row) => sum + (way ? system.right[starts[node] + row] * way[axis] : 0),
        0,
      ),
    );
    for (const [end, sign] of [[a, -1], [b, 1]] as const)
      pushes.push(...loadEnd(one, end, {
        statement, point: place, force: [sign * force[0], sign * force[1], sign * force[2]], moment: [sign * force[3], sign * force[4], sign * force[5]],
      }, places, states, second));
  }
  const tied: ReadonlyMap<number, number> = new Map(
    ties.map(({ point, mover }) => [point, mover]),
  );
  for (const [piece, node] of system.pulls.entries()) {
    if (node < 0 || gives[piece] > 0) continue;
    const [a, b]: [number, number] = [pieces[2 * piece], pieces[2 * piece + 1]];
    const way: readonly number[] = [0, 1, 2].map(
      (axis) => places[3 * b + axis] - places[3 * a + axis],
    );
    const pull: number = system.right[starts[node]] /
      Math.sqrt(way[0] * way[0] + way[1] * way[1] + way[2] * way[2]);
    for (const [point, sign] of [
      [a, 1],
      [b, -1],
    ]) {
      const mover: number | undefined = tied.get(point);
      if (mover === undefined) continue;
      pushes.push({
        statement: -1,
        mover,
        rigid: -1,
        force: [
          sign * pull * way[0],
          sign * pull * way[1],
          sign * pull * way[2],
        ],
        point: [places[3 * point], places[3 * point + 1], places[3 * point + 2]],
      });
    }
  }
  /** An event sums the forces of the step in which both met, so the push of the rebound counts there over its time. */
  function more(
    force: readonly [number, number, number],
    normal: readonly number[],
    impulse: number,
  ): readonly [number, number, number] {
    const size: number = impulse / length;
    return [
      force[0] + size * normal[0],
      force[1] + size * normal[1],
      force[2] + size * normal[2],
    ];
  }
  const momenta: Float64Array = readMomenta(rigids, turned, second);
  return {
    pushes,
    touches: touches.map((touch, index) => ({
      ...touch,
      load: {
        ...touch.load,
        force: more(touch.load.force, touch.normal, impulses[index]),
      },
    })),
    laps: laps.map((lap, index) => ({
      ...lap,
      force: more(lap.force, lap.normal, impulses[touches.length + index]),
    })),
    state: {
      ...state,
      speeds: after,
      past: after,
      rigids: turned,
      rigidsBefore: turned,
      momenta,
      momentaBefore: momenta,
      step: 0,
      jumped: true,
    },
  };
}

/** How many times as heavy as what it stops a touch counts here. So much of a speed is left over at it. */
const STIFF: number = 1_048_576;

/** A direction of the world in which both sides of a touch must not come nearer. */
interface IStop {
  /** How the first side goes against the second with each node. */
  readonly grips: readonly ILooseGrip[];

  /** What of them the touch pushes. */
  readonly pushed: readonly ILooseGrip[];

  /** Unit direction in which both part. */
  readonly up: readonly number[];

  /** Metres per second at which they part before. */
  readonly parts: number;

  /** Metres per second at which they part afterwards, or `null` for a touch that only holds. */
  readonly wanted: number | null;

  /** Newtons for each metre per second that is missing, over a second. */
  readonly stiffness: number;
}

/** What of a step an impact of cords changes. */
interface IRebound {
  readonly state: ILooseState;
  readonly touches: readonly ILooseTouch[];
  readonly laps: readonly ILooseLapTouch[];

  /** What led things and rigid bodies get beside it, newton seconds. */
  readonly pushes: readonly ILooseLoad[];
}
