import { turnVector } from "../influence/turnVector";
import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";
import { addRow } from "./addRow";
import { gripEnd } from "./gripEnd";
import { loadEnd } from "./loadEnd";
import { multiplyTurns } from "./multiplyTurns";
import { readFrameTurn } from "./readFrameTurn";
import { readHold } from "./readHold";
import { readOpening } from "./readOpening";
import { readRows } from "./readRows";
import { readTurn } from "./readTurn";
import { stiffenArm } from "./stiffenArm";
import { writeStrand } from "./writeStrand";

/**
 * Write the forces of the holds, and that both ends stay together in the held directions.
 *
 * Where a direction is open both ends lie apart in it. The force then acts on both sides at the place of
 * the first end, so that it turns the pair of them by nothing.
 *
 * A hold on a rigid body gives way as little as a touch does. So two of them on one body
 * share its weight, where rigid ones would have no single answer. A turn that only points can answer, or a frame
 * that a rule turns by where something lies, gives way alike, because these may not be able to follow all of it.
 *
 * What turns the axes of a place on points is borne by these points, and by the root of their body where it
 * takes part in that turn. So the forces of a hold add up to nothing, their moments too, but for what `readMade` says
 * that the world bears.
 *
 * @param states Thirteen numbers for each rigid body at the present places.
 * @param from The state at the begin of the step.
 * @param begin Second at the begin of the step.
 * @param second Second at its end. A led end is read there.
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
  begin: number,
  second: number,
): { readonly loads: readonly ILooseLoad[]; readonly depth: number; readonly pushed: readonly number[] } {
  const { holds, lengths } = one;
  const loads: ILooseLoad[] = [];
  const pushed: number[] = [];
  let depth: number = 0;
  for (
    const [hold, { statement, a, b, over, directions, turns, rows: more }] of
    holds.entries()
  ) {
    const node: number = system.holds[hold];
    if (node < 0) continue;
    if (over) {
      const strand = writeStrand(
        one,
        system,
        { ...holds[hold], over },
        places,
        states,
        from,
        pulls,
        hold,
        begin,
        second,
      );
      loads.push(...strand.loads);
      depth = Math.max(depth, strand.depth);
      continue;
    }
    /** A turn gives way as a touch does at the end of the smaller body. */
    const { near, far, lever, bare, soft, across } = readHold(
      one,
      holds[hold],
      places,
      states,
      second,
    );
    const grips: readonly ILooseGrip[] = [
      ...gripEnd(one, system, a, 1, near.place, places, states, second).grips,
      ...gripEnd(one, system, b, -1, near.place, places, states, second).grips,
    ];
    const [ox, oy, oz] = readOpening(one, holds[hold], from, begin, second);
    /** The first end without the way that is not closed yet. */
    const met: readonly [number, number, number] = [
      near.place[0] - ox,
      near.place[1] - oy,
      near.place[2] - oz,
    ];
    const gap: readonly number[] = met.map(
      (value, axis) => value - far.place[axis],
    );
    // Point holds can duplicate the length row of an already taut cord.
    const give: number = bare ? Math.sqrt(Number.EPSILON) * from.give : from.give;
    const force: [number, number, number] = [0, 0, 0];
    const moment: [number, number, number] = [0, 0, 0];
    const rows: number = directions.length / 3;
    for (let row: number = 0; row < rows; ++row) {
      const own = {
        x: directions[3 * row],
        y: directions[3 * row + 1],
        z: directions[3 * row + 2],
      };
      const way: readonly number[] = far.frame
        ? turnVector(far.frame, own, 1)
        : [own.x, own.y, own.z];
      const pull: number = pulls[lengths.length + HELD * hold + row];
      for (let axis: number = 0; axis < 3; ++axis)
        force[axis] += pull * way[axis];
      addRow(system, grips, [...way, 0, 0, 0], pull, 0, {
        node,
        row,
        miss: way[0] * gap[0] + way[1] * gap[1] + way[2] * gap[2],
        give,
      });
      depth = Math.max(depth, give * Math.abs(pull));
    }
    if (turns) {
      const [x, y, z, w] = multiplyTurns(
        readFrameTurn(far.frame!),
        from.bonds.subarray(4 * hold, 4 * hold + 4),
      );
      const miss: readonly number[] = across(
        readTurn(multiplyTurns(readFrameTurn(near.frame!), [-x, -y, -z, w])),
      );
      for (let axis: number = 0; axis < 3; ++axis) {
        const pull: number = pulls[lengths.length + HELD * hold + rows + axis];
        const way: readonly number[] = across(
          [0, 1, 2].map((k) => (k === axis ? 1 : 0)),
        );
        for (let k: number = 0; k < 3; ++k) moment[k] += pull * way[k];
        addRow(system, grips, [0, 0, 0, ...way], pull, 0, {
          node,
          row: rows + axis,
          miss: miss[axis],
          give: soft ? from.give / (lever * lever) : 0,
        });
      }
    }
    for (
      const [k, { way, miss, state }] of
      readRows(more, { ...near, place: met }, far, second).entries()
    ) {
      const row: number = rows + (turns ? 3 : 0) + k;
      const pullIndex: number = lengths.length + HELD * hold + row;
      const pull: number = pulls[pullIndex]!;
      if (state === "free") {
        // What is within its bounds is pushed by nothing.
        const size: number = system.elimination.sizes[node];
        system.right[system.elimination.starts[node] + row] -= pull;
        addBlock(
          system,
          node,
          node,
          Array.from(
            { length: size * size },
            (_, at) => (at === (size + 1) * row ? 1 : 0),
          ),
          1,
        );
        continue;
      }
      if (state === "pushed") pushed.push(pullIndex);
      const isTurn: boolean = more[k].axis > 2;
      const reach: number = isTurn ? lever : 1;
      const yields: number = (state === "pushed" || isTurn ? from.give : give) /
        (reach *
        reach);
      const able: readonly number[] = isTurn
        ? [0, 0, 0, ...across(way.slice(3))]
        : way;
      for (let axis: number = 0; axis < 3; ++axis) {
        force[axis] += pull * able[axis];
        moment[axis] += pull * able[3 + axis];
      }
      addRow(system, grips, able, pull, 0, { node, row, miss, give: yields });
      if (!isTurn || !soft)
        depth = Math.max(depth, yields * Math.abs(pull) * reach);
    }
    // Of such a turn only what they can follow gives way.
    if (soft && lever < Infinity)
      depth =
        Math.max(depth, (from.give / lever) * Math.sqrt(moment[0] ** 2 + moment[1] ** 2 + moment[2] ** 2));
    for (const { node: own, share, arm } of grips)
      if (arm)
      stiffenArm(system, own, arm, force.map((
      value,
    ) => -share * value));
    for (const [end, sign] of [[a, -1], [b, 1]] as const)
      loads.push(...loadEnd(one, end, {
        statement, point: near.place, force: [sign * force[0], sign * force[1], sign * force[2]], moment: [sign * moment[0], sign * moment[1], sign * moment[2]],
      }, places, states, second));
  }
  return { loads, depth, pushed };
}
