import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { readMomentum } from "./readMomentum";

/** Read the energy of motion of everything that is loose, joules. */
export function readEnergy(
  { masses, rigids: bodies }: ILooseCase,
  { speeds, rigids }: Pick<ILooseState, "speeds" | "rigids">,
  second: number,
): number {
  let sum: number = 0;
  for (const [point, mass] of masses.entries())
    sum +=
      (mass *
      (speeds[3 * point] * speeds[3 * point] +
      speeds[3 * point + 1] * speeds[3 * point + 1] +
      speeds[3 * point + 2] * speeds[3 * point + 2])) / 2;
  for (const [number, body] of bodies.entries()) {
    const state: Float64Array = rigids.subarray(
      STATE * number,
      STATE * (number + 1),
    );
    const { values } = readMomentum(body, state, second);
    sum +=
      (body.mass * (state[7] * state[7] +
      state[8] * state[8] +
      state[9] * state[9]) +
      values[0] * state[10] +
      values[1] * state[11] +
      values[2] * state[12]) / 2;
  }
  return sum;
}
