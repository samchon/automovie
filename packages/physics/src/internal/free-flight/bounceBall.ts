import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import type { IImpactContact } from "../impact/IImpactContact";
import { prepareContact } from "../impact/prepareContact";
import { readSliding } from "../impact/readSliding";
import { solveTouch } from "../impact/solveTouch";
import { spanTouch } from "../impact/spanTouch";
import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import { readPassing } from "./readPassing";
import { solveInertia } from "./solveInertia";
import { turnInertia } from "./turnInertia";

/**
 * Let a ball bounce off something that keeps its movement.
 *
 * Delegates normal restitution and Coulomb disk friction directly to the shared
 * rigid-body contact solver (`prepareContact` + `solveTouch`).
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
  const arm: readonly [number, number, number] = [
    -ball! * normal[0],
    -ball! * normal[1],
    -ball! * normal[2],
  ];
  const spin: readonly [number, number, number] = AutoMovieGeometryVectorsOperations.cross(
    state.subarray(10, 13),
    arm,
  );
  const at: Float64Array = state.slice();
  for (let axis: number = 0; axis < 3; ++axis) {
    at[axis] += arm[axis];
    at[7 + axis] += spin[axis];
  }
  const passing: readonly number[] = readPassing(solids[solid], second, at);
  const [nVec, t1Vec, t2Vec] = spanTouch({
    x: normal[0],
    y: normal[1],
    z: normal[2],
  });
  const n: readonly [number, number, number] = [nVec.x, nVec.y, nVec.z];
  const t1: readonly [number, number, number] = [t1Vec.x, t1Vec.y, t1Vec.z];
  const t2: readonly [number, number, number] = [t2Vec.x, t2Vec.y, t2Vec.z];
  const closing: number = AutoMovieGeometryVectorsOperations.dot(passing, n);
  if (closing >= 0) return { state, impulse: none };
  const friction: number = readSliding(response);
  const invMass: number = 1 / mass;
  const block: Float64Array = new Float64Array(9);
  block[0] = invMass;
  let turned1: readonly number[] | null = null;
  let turned2: readonly number[] | null = null;
  if (friction > 0) {
    const shape: Float64Array = new Float64Array(15);
    const turn: Float64Array = new Float64Array(9);
    body.read(second, shape);
    writeAttitude(state[3], state[4], state[5], state[6], turn, 0);
    const inertia: Float64Array = turnInertia(shape, 6, turn);
    const lever1: readonly [number, number, number] = AutoMovieGeometryVectorsOperations.cross(arm, t1);
    const lever2: readonly [number, number, number] = AutoMovieGeometryVectorsOperations.cross(arm, t2);
    turned1 = solveInertia(inertia, lever1);
    turned2 = solveInertia(inertia, lever2);
    block[4] = invMass + AutoMovieGeometryVectorsOperations.dot(lever1, turned1);
    const mixed: number = AutoMovieGeometryVectorsOperations.dot(lever1, turned2);
    block[5] = mixed;
    block[7] = mixed;
    block[8] = invMass + AutoMovieGeometryVectorsOperations.dot(lever2, turned2);
  }
  const contact: IImpactContact = prepareContact(0, block, 0, {
    friction,
    restitution: response.restitution,
    stated: response.stated,
  });
  const [pn, pt1, pt2] = solveTouch(
    contact,
    [closing, AutoMovieGeometryVectorsOperations.dot(passing, t1), AutoMovieGeometryVectorsOperations.dot(passing, t2)],
    -response.restitution * closing,
    null,
  );
  const impulse: readonly [number, number, number] = [
    pn * n[0] + pt1 * t1[0] + pt2 * t2[0],
    pn * n[1] + pt1 * t1[1] + pt2 * t2[1],
    pn * n[2] + pt1 * t1[2] + pt2 * t2[2],
  ];
  const out: Float64Array = state.slice();
  for (let axis: number = 0; axis < 3; ++axis) {
    out[7 + axis] += impulse[axis] * invMass;
    if (turned1 !== null && turned2 !== null)
      out[10 + axis] += pt1 * turned1[axis] + pt2 * turned2[axis];
  }
  return { state: out, impulse };
}
