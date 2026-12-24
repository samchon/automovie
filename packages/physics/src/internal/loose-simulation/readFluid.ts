import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { readSize } from "../influence/readSize";
import { turnVector } from "../influence/turnVector";
import type { ILooseLaw } from "./ILooseLaw";

/**
 * Read how fast a fluid goes at a place, in world axes.
 *
 * @param frame The frame of its surface at the second.
 */
export function readFluid(
  { vary }: ILooseLaw,
  { flow, size }: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
  frame: Float64Array,
  second: number,
  place: readonly number[],
): [number, number, number] {
  const [x, y, z]: readonly number[] = place.map(
    (one, axis) => one - frame[axis],
  );
  const speed: number = Math.sqrt(
    flow.x * flow.x + flow.y * flow.y + flow.z * flow.z,
  );
  let share: number = readSize(size, second);
  if (vary && speed > 0) {
    const [a, b, c] = turnVector(frame, flow, 1 / speed);
    share *=
      vary(a * x + b * y + c * z, frame[4] * x + frame[7] * y + frame[10] * z, second);
  }
  const [vx, vy, vz] = turnVector(frame, flow, share);
  return [
    vx + frame[12] + frame[16] * z - frame[17] * y,
    vy + frame[13] + frame[17] * x - frame[15] * z,
    vz + frame[14] + frame[15] * y - frame[16] * x,
  ];
}
