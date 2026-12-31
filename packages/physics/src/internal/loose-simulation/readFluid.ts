import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { readSize } from "../influence/readSize";
import { turnVector } from "../influence/turnVector";
import type { ILooseLaw } from "./ILooseLaw";
import { readSpeed } from "./readSpeed";
import { readSurface } from "./readSurface";

/**
 * Read how fast a fluid goes at a place, in world axes.
 *
 * Waves take what is near along with their own speed, and the stream runs over the frame that carries them.
 *
 * @param frame The frame that carries it at the second.
 * @param side Whether its size before a jump at the second counts or the one after it.
 */
export function readFluid(
  { vary, wave }: ILooseLaw,
  { flow, size }: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
  frame: Float64Array,
  second: number,
  place: readonly number[],
  surface?: Float64Array,
  side: "left" | "right" = "right",
): [number, number, number] {
  const [x, y, z]: readonly number[] = place.map(
    (one, axis) => one - frame[axis],
  );
  const speed: number = Math.sqrt(
    flow.x * flow.x + flow.y * flow.y + flow.z * flow.z,
  );
  let share: number = readSize(size, second, side);
  if (vary && speed > 0) {
    const [a, b, c] = turnVector(frame, flow, 1 / speed);
    share *=
      vary(a * x + b * y + c * z, frame[4] * x + frame[7] * y + frame[10] * z, second);
  }
  const [vx, vy, vz] = turnVector(frame, flow, share);
  const [sx, sy, sz] = readSpeed(
    surface ?? readSurface(wave, frame, second, place),
    place,
  );
  return [vx + sx, vy + sy, vz + sz];
}
