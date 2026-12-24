import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseState } from "./ILooseState";
import type { ILooseSweep } from "./ILooseSweep";
import { gripEnd } from "./gripEnd";
import { moveRows } from "./moveRows";
import { multiplyTurns } from "./multiplyTurns";
import { readFrameTurn } from "./readFrameTurn";
import { readGrips } from "./readGrips";
import { readHold } from "./readHold";
import { readRows } from "./readRows";
import { readTurn } from "./readTurn";
import { turnSwing } from "./turnSwing";

/** What the holds did. */
interface IHolding {
  /** What the ends receive that are no points. */
  readonly loads: readonly ILooseLoad[];

  /** Numbers of the holds whose pull exceeded their bound. */
  readonly parted: readonly number[];
}

/** One condition between both ends. */
interface ICondition {
  /** Six numbers in world axes: a way and a turn. */
  readonly way: readonly number[];
  readonly miss: number;

  /** What it gives way for each newton or newton metre. */
  readonly give: number;
}

/**
 * Keep both ends of the holds of sheets and volumes together in a small step, all directions of a hold at once.
 *
 * What turns the axes of a place on points moves these points, as in the system of cords and rigid bodies. A turn
 * gives way as little as a touch does, because points may not be able to follow all of it.
 *
 * @param numbers The holds.
 * @param second End of the step.
 */
export function holdMeshes(one: ILooseCase, sweep: ILooseSweep, numbers: readonly number[], { calm, bonds, give }: ILooseState, second: number): IHolding {
  const loads: ILooseLoad[] = [];
  const parted: number[] = [];
  if (numbers.length === 0) return { loads, parted };
  // Points and bodies stand for themselves here.
  const nodes = { points: Array.from(one.masses, (_, point) => point), rigids: one.rigids.map((_, rigid) => rigid) };
  for (const hold of numbers) {
    const { statement, a, b, directions, turns, rows, breaks } = one.holds[hold];
    const { near, far, lever, across } = readHold(one, one.holds[hold], sweep.places, sweep.states, second);
    const soft: number = give / (lever * lever);
    const conditions: ICondition[] = [];
    for (let at: number = 0; at < directions.length; at += 3) {
      const own = { x: directions[at], y: directions[at + 1], z: directions[at + 2] };
      const way: readonly number[] = far.frame ? turnVector(far.frame, own, 1) : [own.x, own.y, own.z];
      conditions.push({ way: [...way, 0, 0, 0], miss: way.reduce((sum, value, axis) => sum + value * (near.place[axis] - far.place[axis]), 0), give: 0 });
    }
    if (turns) {
      const [x, y, z, w] = multiplyTurns(readFrameTurn(far.frame!), bonds.subarray(4 * hold, 4 * hold + 4));
      const miss: readonly number[] = across(readTurn(multiplyTurns(readFrameTurn(near.frame!), [-x, -y, -z, w])));
      for (let axis: number = 0; axis < 3; ++axis) conditions.push({ way: [0, 0, 0, ...across([0, 1, 2].map((k) => (k === axis ? 1 : 0)))], miss: miss[axis], give: soft });
    }
    for (const [k, { way, miss, state }] of readRows(rows, near, far, second).entries())
      if (state !== "free") conditions.push(rows[k].axis > 2 ? { way: [0, 0, 0, ...across(way.slice(3))], miss, give: soft } : { way, miss, give: 0 });
    if (conditions.length === 0) continue;

    const [first, other] = [gripEnd(one, nodes, a, 1, near.place, sweep.places, sweep.states, second), gripEnd(one, nodes, b, -1, near.place, sweep.places, sweep.states, second)];
    const grips: readonly ILooseGrip[] = [...first.grips, ...other.grips];
    const count: number = conditions.length;
    /** How the conditions grow with each point and each body. One of them may take part in several ways. */
    const [points, bodies]: readonly Map<number, Float64Array>[] = [new Map(), new Map()];
    for (const [row, { way }] of conditions.entries())
      for (const { node, point, numbers: own } of readGrips(grips, way)) {
        const [all, key, width]: readonly [Map<number, Float64Array>, number, number] = point < 0 ? [bodies, node, 6] : [points, point, 3];
        const sum: Float64Array = all.get(key) ?? new Float64Array(width * count);
        all.set(key, sum);
        for (let k: number = 0; k < width; ++k) sum[width * row + k] += own[k];
      }
    const list: readonly number[] = [...points.keys()];
    const moves: Float64Array = new Float64Array(3 * list.length * count);
    for (const [k, point] of list.entries())
      for (let row: number = 0; row < count; ++row) moves.set(points.get(point)!.subarray(3 * row, 3 * row + 3), 3 * (list.length * row + k));
    const gives: Float64Array = Float64Array.from({ length: count * count }, (_, k) => (k % (count + 1) === 0 ? conditions[k / (count + 1)].give : 0));
    const pulls: Float64Array = moveRows(sweep, list, moves, Float64Array.from(conditions, ({ miss }) => miss), gives, 0, [...bodies].map(([rigid, own]) => ({ rigid, moves: own })));

    const force: readonly number[] = [0, 1, 2, 3, 4, 5].map((axis) => conditions.reduce((sum, { way }, row) => sum + pulls[row] * way[axis], 0));
    // What brings both together where nothing before counts is no lasting pull.
    if (breaks !== null && calm >= 0 && Math.sqrt(force[0] ** 2 + force[1] ** 2 + force[2] ** 2) > breaks) parted.push(hold);
    for (const [end, sign] of [[a, 1], [b, -1]] as const)
      if (end.points.length === 0)
        loads.push({
          statement, mover: end.rigid >= 0 ? -1 : end.mover, rigid: end.rigid, point: near.place,
          force: [-sign * force[0], -sign * force[1], -sign * force[2]], moment: [-sign * force[3], -sign * force[4], -sign * force[5]],
        });
    for (const [{ site }, { root }] of [[a, first], [b, other]] as const) {
      if (!site || !root) continue;
      const [x, y, z]: readonly [number, number, number] = turnSwing(root, force);
      loads.push({ statement, mover: site.root.rigid >= 0 ? -1 : site.root.mover, rigid: site.root.rigid, point: near.place, force: [0, 0, 0], moment: [-x, -y, -z] });
    }
  }
  return { loads, parted };
}
