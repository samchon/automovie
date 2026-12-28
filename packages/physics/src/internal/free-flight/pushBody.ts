import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightCase } from "./IFlightCase";
import { solveInertia } from "./solveInertia";
import { turnInertia } from "./turnInertia";
import { writeRoot } from "./writeRoot";

/** Give a body the pushes that are stated for one second. The state is about its centre of mass. */
export function pushBody(
  { body, mass, outside }: Pick<IFlightCase, "body" | "mass" | "outside">,
  state: Float64Array,
  second: number,
  pushes: readonly AutoMoviePhysicsInfluencePreparing.IPush[] = outside?.pushes.filter((push) => push.second === second) ?? [],
): Float64Array {
  if (pushes.length === 0) return state;
  const root: Float64Array = writeRoot(body, second, state, 1);
  const shape: Float64Array = new Float64Array(15);
  const turn: Float64Array = new Float64Array(9);
  body.read(second, shape);
  writeAttitude(state[3], state[4], state[5], state[6], turn, 0);
  const inertia: Float64Array = turnInertia(shape, 6, turn);
  const [x, y, z]: readonly number[] = [0, 1, 2].map(
    (axis) => root[axis] - state[axis],
  );
  const out: Float64Array = state.slice();
  const push: Float64Array = new Float64Array(6);
  for (const { read } of pushes) {
    read(root, push);
    const [fx, fy, fz, mx, my, mz] = push;
    const spin: readonly number[] = solveInertia(inertia, [
      mx + y * fz - z * fy,
      my + z * fx - x * fz,
      mz + x * fy - y * fx,
    ]);
    for (let axis: number = 0; axis < 3; ++axis) {
      out[7 + axis] += push[axis] / mass;
      out[10 + axis] += spin[axis];
    }
  }
  return out;
}
