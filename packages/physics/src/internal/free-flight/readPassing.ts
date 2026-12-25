import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "../influence/FRAME";
import { readMoveFrame } from "../influence/readMoveFrame";

/**
 * Read the speed of a point against a solid, metres per second in world axes.
 *
 * @param at Place of the point, and from the eighth number on its speed.
 */
export function readPassing(
  solid: AutoMoviePhysicsInfluencePreparing.IMove,
  second: number,
  at: ArrayLike<number>,
): readonly [number, number, number] {
  const frame: Float64Array = new Float64Array(FRAME);
  readMoveFrame(solid, second, frame, 0);
  const [x, y, z]: [number, number, number] = [
    at[0] - frame[0],
    at[1] - frame[1],
    at[2] - frame[2],
  ];
  const [a, b, c]: [number, number, number] = [frame[15], frame[16], frame[17]];
  return [
    at[7] - frame[12] - b * z + c * y,
    at[8] - frame[13] - c * x + a * z,
    at[9] - frame[14] - a * y + b * x,
  ];
}
