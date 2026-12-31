import { STATE } from "../free-flight/STATE";
import type { ILooseRun } from "./ILooseRun";
import { answersPush } from "./answersPush";
import { readSpeed } from "./readSpeed";
import { turnRigid } from "./turnRigid";

/**
 * Let what met something firm part again with its share of the closing speed.
 *
 * @param speeds Speeds of all points behind the step, which are written.
 * @param states The rigid bodies there, whose speeds are written.
 * @returns Whether anything has changed.
 * @reference Müller, Macklin, Chentanez, Jeschke and Kim, Detailed rigid body simulation with extended position based dynamics,
 *   Comput. Graph. Forum 39, 2020, section 3.6: the restitution as a change of the speeds behind the step.
 */
export function bounceMeshes(
  { sweep: { length, lightness, inerts, workspace }, frames, bounces }: ILooseRun,
  speeds: Float64Array,
  states: Float64Array,
): boolean {
  let bounced: boolean = false;
  for (const { lever, solid, up, parts, sum, turned } of bounces) {
    workspace?.work.debit("operations");
    const { points, shares, rigid, arm } = lever;
    const moves: boolean = answersPush(lever, -1);
    const place: readonly number[] = rigid < 0
      ? [0, 0, 0]
      : arm.map((value, axis) => states[STATE * rigid + axis] + value);
    const own: readonly number[] = [
      up[0],
      up[1],
      up[2],
      arm[1] * up[2] - arm[2] * up[1],
      arm[2] * up[0] - arm[0] * up[2],
      arm[0] * up[1] - arm[1] * up[0],
    ];
    let goes: number = -parts;
    let light: number = 0;
    for (const [k, point] of points.entries()) {
      for (let axis: number = 0; axis < 3; ++axis)
        goes += shares[k] * up[axis] * speeds[3 * point +
        axis];
      if (answersPush(lever, shares[k]))
        light += shares[k] * shares[k] * lightness[point];
    }
    if (solid >= 0)
      goes -= readSpeed(frames[solid][1], [sum.place[0] / sum.size, sum.place[1] / sum.size, sum.place[2] / sum.size]).reduce((
      all,
      value,
      axis,
    ) => all + up[axis] * value, 0);
    const answers: readonly number[] = rigid < 0
      ? []
      : turnRigid(inerts, rigid, own);
    for (const [k, value] of answers.entries()) {
      if (moves) light += value * own[k];
      goes -= own[k] * states[STATE * rigid + 7 + k];
    }
    if (goes >= 0 || light <= 0) continue;
    const push: number = -goes / light;
    bounced = true;
    for (const [k, point] of points.entries())
      if (answersPush(lever, shares[k]))
        for (
        let axis: number = 0;
        axis < 3;
        ++axis
      )
        speeds[3 * point +
        axis] += push * shares[k] * lightness[point] * up[axis];
    if (moves)
      for (const [k, value] of answers.entries())
      states[STATE * rigid +
      7 +
      k] -=
      push * value;
    // An event sums the forces of the step in which both met, so the push of the rebound counts there over its time.
    const spot: readonly number[] = rigid < 0
      ? sum.place.map((value) => (sum.size > 0 ? value / sum.size : 0))
      : place;
    const force: readonly number[] = up.map(
      (value) => ((turned ? 1 : -1) * push * value) / length,
    );
    for (let axis: number = 0; axis < 3; ++axis) {
      const [next, last]: [number, number] = [(axis + 1) % 3, (axis + 2) % 3];
      sum.force[axis] += force[axis];
      sum.moment[axis] += spot[next] * force[last] - spot[last] * force[next];
    }
  }
  return bounced;
}
