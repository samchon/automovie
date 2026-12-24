import { STATE } from "../free-flight/STATE";
import { turnVector } from "../influence/turnVector";
import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";
import { addRow } from "./addRow";
import { multiplyTurns } from "./multiplyTurns";
import { readEnd } from "./readEnd";
import { readFrameTurn } from "./readFrameTurn";
import { readRows } from "./readRows";
import { readTurn } from "./readTurn";
import { stiffenArm } from "./stiffenArm";

/**
 * Write the forces of the holds, and that both ends stay together in the held directions.
 *
 * Where a direction is open both ends lie apart in it. The force then acts on both sides at the place of
 * the first end, so that it turns the pair of them by nothing.
 *
 * A hold on a rigid body gives way as little as a touch does. So two of them on one body
 * share its weight, where rigid ones would have no single answer.
 *
 * @param states Thirteen numbers for each rigid body at the present places.
 * @param from The state at the begin of the step.
 * @param second Second at the end of the step. A led end is read there.
 * @param pulls The pulls of the pieces, then six numbers for each hold.
 * @returns What the ends receive that are no points, and the greatest way by which a rigid body gave.
 */
export function writeHolds(
  one: ILooseCase,
  system: ILooseSystem,
  places: Float64Array,
  states: Float64Array,
  from: ILooseState,
  pulls: Float64Array,
  second: number,
): { readonly loads: readonly ILooseLoad[]; readonly depth: number } {
  const { holds, lengths, rigids } = one;
  const loads: ILooseLoad[] = [];
  let depth: number = 0;
  function gripsOf({ points, weights, rigid }: ILooseEnd, sign: 1 | -1, place: readonly number[]): readonly ILooseGrip[] {
    if (rigid >= 0) {
      const [x, y, z]: readonly number[] = place.map((value, axis) => value - states[STATE * rigid + axis]);
      return [{ node: system.rigids[rigid], point: -1, share: sign, arm: [x, y, z] }];
    }
    return points.map((point, k) => ({ node: system.points[point], point, share: sign * weights[k], arm: null }));
  }
  for (const [hold, { statement, a, b, directions, turns, rows: more }] of holds.entries()) {
    const node: number = system.holds[hold];
    if (node < 0) continue;
    const [near, far] = [readEnd(one, a, places, states, second), readEnd(one, b, places, states, second)];
    const grips: readonly ILooseGrip[] = [...gripsOf(a, 1, near.place), ...gripsOf(b, -1, near.place)];
    const gap: readonly number[] = near.place.map((value, axis) => value - far.place[axis]);
    const give: number = a.rigid < 0 && b.rigid < 0 ? 0 : from.give;
    const force: [number, number, number] = [0, 0, 0];
    const moment: [number, number, number] = [0, 0, 0];
    const rows: number = directions.length / 3;
    for (let row: number = 0; row < rows; ++row) {
      const own = { x: directions[3 * row], y: directions[3 * row + 1], z: directions[3 * row + 2] };
      const way: readonly number[] = far.frame ? turnVector(far.frame, own, 1) : [own.x, own.y, own.z];
      const pull: number = pulls[lengths.length + HELD * hold + row];
      for (let axis: number = 0; axis < 3; ++axis) force[axis] += pull * way[axis];
      addRow(system, grips, [...way, 0, 0, 0], pull, 0, { node, row, miss: way[0] * gap[0] + way[1] * gap[1] + way[2] * gap[2], give });
      depth = Math.max(depth, give * Math.abs(pull));
    }
    if (turns) {
      const [x, y, z, w] = multiplyTurns(readFrameTurn(far.frame!), from.bonds.subarray(4 * hold, 4 * hold + 4));
      const miss: readonly number[] = readTurn(multiplyTurns(readFrameTurn(near.frame!), [-x, -y, -z, w]));
      for (let axis: number = 0; axis < 3; ++axis) {
        const pull: number = pulls[lengths.length + HELD * hold + rows + axis];
        moment[axis] += pull;
        addRow(system, grips, [0, 1, 2, 3, 4, 5].map((k) => (k === 3 + axis ? 1 : 0)), pull, 0, { node, row: rows + axis, miss: miss[axis], give: 0 });
      }
    }
    /** A turn gives way as a touch does at the end of the smaller body. */
    const lever: number = Math.min(...[a, b].flatMap(({ rigid }) => (rigid < 0 ? [] : [rigids[rigid].reach])));
    for (const [k, { way, miss, state }] of readRows(more, near, far, second).entries()) {
      const row: number = rows + (turns ? 3 : 0) + k;
      const pull: number = pulls[lengths.length + HELD * hold + row];
      if (state === "free") {
        // What is within its bounds is pushed by nothing.
        const size: number = system.elimination.sizes[node];
        system.right[system.elimination.starts[node] + row] -= pull;
        addBlock(system, node, node, Array.from({ length: size * size }, (_, at) => (at === (size + 1) * row ? 1 : 0)), 1);
        continue;
      }
      const reach: number = more[k].axis > 2 ? lever : 1;
      const yields: number = (state === "pushed" ? from.give : give) / (reach * reach);
      for (let axis: number = 0; axis < 3; ++axis) {
        force[axis] += pull * way[axis];
        moment[axis] += pull * way[3 + axis];
      }
      addRow(system, grips, way, pull, 0, { node, row, miss, give: yields });
      depth = Math.max(depth, yields * Math.abs(pull) * reach);
    }
    for (const { node: own, share, arm } of grips) if (arm) stiffenArm(system, own, arm, force.map((value) => -share * value));
    for (const [end, sign] of [[a, 1], [b, -1]] as const)
      if (end.mover >= 0 || end.rigid >= 0)
        loads.push({
          statement, mover: end.rigid >= 0 ? -1 : end.mover, rigid: end.rigid, point: near.place,
          force: [-sign * force[0], -sign * force[1], -sign * force[2]], moment: [-sign * moment[0], -sign * moment[1], -sign * moment[2]],
        });
  }
  return { loads, depth };
}
