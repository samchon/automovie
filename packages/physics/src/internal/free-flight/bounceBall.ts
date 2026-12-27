import { readSliding } from "../impact/readSliding";
import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import { readPassing } from "./readPassing";
import { solveInertia } from "./solveInertia";
import { turnInertia } from "./turnInertia";

/**
 * Let a ball bounce off something that keeps its movement.
 *
 * It parts with the stated share of its closing speed. Friction ends the slip of its lowest point, as far as its
 * share of the push goes, and so gives a spin or takes one.
 *
 * @param state About the centre of mass before the touch.
 * @returns The state afterwards, and the push on the ball in newton seconds.
 */
export function bounceBall(
  { body, mass, ball, solids }: IFlightCase,
  state: Float64Array,
  { second, solid, normal }: IFlightTouch,
): { readonly state: Float64Array; readonly impulse: readonly [number, number, number] } {
  const { response } = solids[solid];
  const none: readonly [number, number, number] = [0, 0, 0];
  if (response === null || response === "sticks")
    return { state, impulse: none };
  const arm: readonly number[] = normal.map((one) => -ball! * one);
  const spin: readonly number[] = cross(state.subarray(10, 13), arm);
  const at: Float64Array = state.slice();
  for (let axis: number = 0; axis < 3; ++axis) {
    at[axis] += arm[axis];
    at[7 + axis] += spin[axis];
  }
  const passing: readonly number[] = readPassing(solids[solid], second, at);
  const closing: number = dot(passing, normal);
  if (closing >= 0) return { state, impulse: none };
  const press: number = -(1 + response.restitution) * closing * mass;
  const slip: readonly number[] = passing.map(
    (one, axis) => one - closing * normal[axis],
  );
  const size: number = Math.sqrt(dot(slip, slip));
  const way: readonly number[] = size === 0
    ? none
    : slip.map((one) => one / size);
  const shape: Float64Array = new Float64Array(15);
  const turn: Float64Array = new Float64Array(9);
  body.read(second, shape);
  writeAttitude(state[3], state[4], state[5], state[6], turn, 0);
  const inertia: Float64Array = turnInertia(shape, 6, turn);
  const lever: readonly number[] = cross(arm, way);
  const turned: readonly number[] = solveInertia(inertia, lever);
  const rub: number = Math.min(
    size / (1 / mass + dot(lever, turned)),
    readSliding(response) * press,
  );
  const impulse = normal.map(
    (one, axis) => press * one - rub * way[axis],
  ) as unknown as readonly [number, number, number];
  const out: Float64Array = state.slice();
  for (let axis: number = 0; axis < 3; ++axis) {
    out[7 + axis] += impulse[axis] / mass;
    out[10 + axis] -= rub * turned[axis];
  }
  return { state: out, impulse };
}

function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
): readonly [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
