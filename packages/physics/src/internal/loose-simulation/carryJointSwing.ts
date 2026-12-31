import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import { STATE } from "../free-flight/STATE";
import { applyInertia } from "../free-flight/applyInertia";
import { writeRoot } from "../free-flight/writeRoot";
import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { turnInto } from "../influence/turnInto";
import { turnVector } from "../influence/turnVector";
import { HELD } from "./HELD";
import type { IJointArc } from "./IJointArc";
import type { IJointSwing } from "./IJointSwing";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { MOMENTA } from "./MOMENTA";
import { readFrameTurn } from "./readFrameTurn";
import { readJoint } from "./readJoint";
import { readJointArc } from "./readJointArc";
import { readMomentum } from "./readMomentum";
import { readMover } from "./readMover";
import { readPoseFrame } from "./readPoseFrame";

/**
 * Put the pose, speed and momentum into a private result buffer. At the end
 * also recover the friction grip and the reaction on the prescribed support.
 * The support and the child are links of one body, so the reaction is internal.
 */
export function carryJointSwing(
  one: ILooseCase,
  state: ILooseState,
  number: number,
  { joint, arcs, acceleration }: IJointSwing,
  second: number,
): void {
  const { motion, child, first, mover, frame, lever, freedoms } = joint;
  if (motion.type !== "axes") return;
  const rigid = one.rigids[child];
  const last: IJointArc = arcs[arcs.length - 1];
  const arc: IJointArc = second === last.end ? last : arcs.find(({ end }) => second <= end)!;
  const [place, speed]: readonly [number, number] = second === arc.end
    ? [arc.final, arc.rate]
    : readJointArc(arc, second - arc.start);
  const base: Float64Array = readMover(one.movers[mover], frame, second, "left");
  const link: Float64Array = new Float64Array(FRAME);
  carryFrame(base, 0, readPoseFrame(motion, [place]), 0, link, 0);
  const axis: readonly number[] = turnVector(base, motion.axes[0].direction, 1);
  const turns: boolean = freedoms[0].turns;
  const root: Float64Array = new Float64Array(STATE);
  root.set(link.subarray(0, 3));
  root.set(readFrameTurn(link), 3);
  root.set(base.subarray(12, 15), 7);
  for (let i: number = 0; i < 3; ++i) root[(turns ? 10 : 7) + i] += speed * axis[i];
  const centre: Float64Array = writeRoot(rigid.shape, second, root, -1);
  const { values, inertia } = readMomentum(rigid, centre, second);
  state.rigids.set(centre, child * STATE);
  state.momenta.set(values, child * MOMENTA);
  state.turns[first] = place;
  if (second !== last.end) return;
  state.grips[first] = place - last.friction * (turns ? state.give / (lever * lever) : state.give);
  state.sides[first] = 0;
  const arm: readonly number[] = AutoMovieGeometryVectorsOperations.subtract(centre, root);
  const omega: Float64Array = centre.subarray(10);
  const alpha: readonly number[] = AutoMovieGeometryVectorsOperations.scale(axis, acceleration);
  const rate: readonly number[] = turns
    ? AutoMovieGeometryVectorsOperations.add(AutoMovieGeometryVectorsOperations.cross(alpha, arm), AutoMovieGeometryVectorsOperations.cross(omega, AutoMovieGeometryVectorsOperations.cross(omega, arm)))
    : alpha;
  const { gravity } = one.props;
  const force: readonly number[] = AutoMovieGeometryVectorsOperations.scale(AutoMovieGeometryVectorsOperations.subtract([gravity.x, gravity.y, gravity.z], rate), rigid.mass);
  const moment: readonly number[] = turns
    ? AutoMovieGeometryVectorsOperations.subtract(AutoMovieGeometryVectorsOperations.cross(arm, force), AutoMovieGeometryVectorsOperations.add(applyInertia(inertia, alpha), AutoMovieGeometryVectorsOperations.cross(omega, values)))
    : AutoMovieGeometryVectorsOperations.cross(arm, force);
  const load: readonly number[] = [
    ...turnInto(base, 0, force[0], force[1], force[2]),
    ...AutoMovieGeometryVectorsOperations.scale(turnInto(base, 0, moment[0], moment[1], moment[2]), 1 / (lever * lever)),
  ];
  // readJoint orthonormalizes the rows before multiplying their angular
  // entries by the lever. Undo both factors when projecting a wrench.
  const offset: number = one.lengths.length + HELD * (one.holds.length + number);
  const { closed } = readJoint(joint, base, link, [place]);
  state.pulls.fill(0, offset, offset + HELD);
  for (const [row, way] of closed.entries())
    state.pulls[offset + row] = way.reduce((sum, value, i) => sum + value * load[i], 0);
}
