import { STATE } from "../free-flight/STATE";
import type { ILooseSweep } from "./ILooseSweep";

/** Read how far a small step has moved a place of a rigid body so far, metres. A led one is moved by nothing. */
export function carryPlace(
  { states, moved }: ILooseSweep,
  rigid: number,
  place: readonly number[],
): readonly [number, number, number] {
  if (rigid < 0) return [0, 0, 0];
  const [x, y, z]: readonly number[] = [0, 1, 2].map(
    (axis) => place[axis] - states[STATE * rigid + axis],
  );
  const [u, v, w, a, b, c] = moved.subarray(6 * rigid, 6 * rigid + 6);
  return [u + b * z - c * y, v + c * x - a * z, w + a * y - b * x];
}
