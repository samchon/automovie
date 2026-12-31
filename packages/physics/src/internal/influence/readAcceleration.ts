import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { readSize } from "./readSize";
import { turnVector } from "./turnVector";

/**
 * Read the acceleration of a field at a place.
 *
 * The centre itself has no direction and gives nothing.
 *
 * @param frame The frame that carries the field.
 * @param ball Metres of the radius of what is pulled around the place, 0 for a point. Nearer to the centre than that, the pull
 *   falls evenly to 0, as the mean over such a ball does.
 * @param side Whether its size before a jump at the second counts or the one after it.
 */
export function readAcceleration(
  { size, even, central }: AutoMoviePhysicsInfluencePreparing.ILaw.IField,
  second: number,
  frame: Float64Array,
  place: ArrayLike<number>,
  ball: number = 0,
  side: "left" | "right" = "right",
): [number, number, number] {
  const share: number = readSize(size, second, side);
  const sum: [number, number, number] = even
    ? turnVector(frame, even, share)
    : [0, 0, 0];
  if (central === 0) return sum;
  const [x, y, z]: [number, number, number] = [
    place[0] - frame[0],
    place[1] - frame[1],
    place[2] - frame[2],
  ];
  const far: number = Math.max(ball, Math.sqrt(x * x + y * y + z * z));
  if (far === 0) return sum;
  const pull: number = (share * central) / (far * far * far);
  return [sum[0] - pull * x, sum[1] - pull * y, sum[2] - pull * z];
}
