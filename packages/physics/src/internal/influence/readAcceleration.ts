import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { readSize } from "./readSize";
import { turnVector } from "./turnVector";

/**
 * Read the acceleration of a field at a place.
 *
 * The centre itself has no direction and gives nothing.
 *
 * @param frame The frame that carries the field.
 * @param radius Metres of an even ball around the place that takes the pull. Inside of it the
 *   pull falls evenly to nothing, as between a ball and a point within it. 0 for a point.
 */
export function readAcceleration(
  { size, even, central }: AutoMoviePhysicsInfluencePreparing.ILaw.IField,
  second: number,
  frame: Float64Array,
  place: ArrayLike<number>,
  radius: number = 0,
): [number, number, number] {
  const share: number = readSize(size, second);
  const sum: [number, number, number] = even ? turnVector(frame, even, share) : [0, 0, 0];
  if (central === 0) return sum;
  const [x, y, z]: [number, number, number] = [place[0] - frame[0], place[1] - frame[1], place[2] - frame[2]];
  const distance: number = Math.max(radius, Math.sqrt(x * x + y * y + z * z));
  if (distance === 0) return sum;
  const pull: number = (share * central) / (distance * distance * distance);
  return [sum[0] - pull * x, sum[1] - pull * y, sum[2] - pull * z];
}
