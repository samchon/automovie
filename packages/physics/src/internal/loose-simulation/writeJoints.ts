import { STATE } from "../free-flight/STATE";
import { turnVector } from "../influence/turnVector";
import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";
import { addRow } from "./addRow";
import { boundJoint } from "./boundJoint";
import { readHinge } from "./readHinge";
import { stiffenArm } from "./stiffenArm";

/** What the joints of a round did. */
interface IJoints {
  /** Radians or metres of each coordinate. */
  readonly turns: Float64Array;

  /** Where the friction of each coordinate holds from now on. */
  readonly grips: Float64Array;

  /** What the led sides receive. */
  readonly loads: readonly ILooseLoad[];

  /** Greatest way past a bound, metres at the lever of its joint. */
  readonly depth: number;
}

/**
 * Write what loose joints hold, and what their springs, dampings, frictions and bounds do.
 *
 * The two links of a joint are bodies of their own. The directions in which it does not let
 * them move are conditions with a pull each, and the others get the moments of its
 * coordinates. A bound pushes as a surface does.
 *
 * @param states Thirteen numbers for each rigid body at the present places.
 * @param turns The coordinates one round before. They are read anew.
 * @param old Value that each coordinate would have if it came to rest at once.
 * @param reach Seconds that turn a way from `old` into a speed.
 * @param pulls The pulls. Those of the joints stand behind those of the holds.
 */
export function writeJoints(
  one: ILooseCase,
  system: ILooseSystem,
  states: Float64Array,
  from: ILooseState,
  turns: Float64Array,
  old: Float64Array,
  reach: number,
  second: number,
  pulls: Float64Array,
): IJoints {
  const { joints, lengths, holds } = one;
  const values: Float64Array = turns.slice();
  const grips: Float64Array = from.grips.slice();
  const loads: ILooseLoad[] = [];
  let depth: number = 0;
  for (const [number, joint] of joints.entries()) {
    const { child, parent, mover, first, freedoms, lever } = joint;
    const { base, link, reading } = readHinge(one, joint, states, values, second, "left");
    values.set(reading.values, first);
    const ends: readonly ILooseGrip[] = [[child, 1], [parent, -1]].flatMap(([rigid, share]): ILooseGrip[] => (rigid < 0 ? [] : [{
      node: system.rigids[rigid], point: -1, share,
      arm: [link[0] - states[STATE * rigid], link[1] - states[STATE * rigid + 1], link[2] - states[STATE * rigid + 2]],
    }]));
    const force: [number, number, number] = [0, 0, 0];
    const moment: [number, number, number] = [0, 0, 0];
    function act(own: readonly number[], pull: number, stiffness: number, condition: Parameters<typeof addRow>[5]): void {
      const way: readonly number[] = [
        ...turnVector(base, { x: own[0], y: own[1], z: own[2] }, 1), ...turnVector(base, { x: own[3], y: own[4], z: own[5] }, 1),
      ];
      addRow(system, ends, way, pull, stiffness, condition);
      // The child is pulled along the negative direction, so its carrier gets the positive one.
      for (let axis: number = 0; axis < 3; ++axis) {
        force[axis] += pull * way[axis];
        moment[axis] += pull * way[3 + axis];
      }
    }

    const node: number = system.joints[number];
    const from6: number = lengths.length + HELD * (holds.length + number);
    for (let row: number = 0; row < HELD; ++row) {
      const pull: number = pulls[from6 + row];
      if (row < reading.closed.length) {
        act(reading.closed[row], pull, 0, { node, row, miss: reading.misses[row], give: 0 });
        continue;
      }
      // What a freedom leaves over pulls nothing.
      system.right[system.elimination.starts[node] + row] -= pull;
      addBlock(system, node, node, Array.from({ length: HELD * HELD }, (_, k) => (k === (HELD + 1) * row ? 1 : 0)), 1);
    }
    for (const { node: own, share, arm } of ends) if (arm) stiffenArm(system, own, arm, force.map((value) => -share * value));

    const bounds = boundJoint(joint, reading.values, from.give);
    for (const [k, freedom] of freedoms.entries()) {
      const at: number = first + k;
      const value: number = values[at];
      const gives: number = freedom.turns ? from.give / (lever * lever) : from.give;
      let pull: number = freedom.stiffness * (value - freedom.rest) + (freedom.damping * (value - old[at])) / reach;
      let stiff: number = freedom.stiffness + freedom.damping / reach;
      const slid: number = value - from.grips[at];
      const most: number = freedom.friction * gives;
      if (most > 0 && Math.abs(slid) <= most) {
        pull += slid / gives;
        stiff += 1 / gives;
      } else {
        const side: number = slid > 0 ? 1 : -1;
        pull += side * freedom.friction;
        grips[at] = value - side * most;
      }
      act(reading.shares[k], pull + bounds[k].pull, stiff + bounds[k].stiffness, null);
      depth = Math.max(depth, bounds[k].depth);
    }
    if (parent < 0) loads.push({ statement: -1, mover, force, moment, point: [link[0], link[1], link[2]] });
  }
  return { turns: values, grips, loads, depth };
}
