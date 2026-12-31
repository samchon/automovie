import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IStreamShare } from "./IStreamShare";
import { readSize } from "./readSize";
import { readSpeed } from "./readSpeed";
import { turnVector } from "./turnVector";

/**
 * Read the speed of a fluid at a place, over that of the frame or the wave that takes it along.
 *
 * @param vary The factor of its mean stream, or `null` for 1.
 * @param carrier The frame that carries the fluid at that second.
 * @param plane The plane of the surface near the place, which is that frame for a plain surface.
 */
export function readStream(
  { flow, size }: Pick<AutoMoviePhysicsInfluencePreparing.ILaw.IFluid, "flow" | "size">,
  vary: IStreamShare | null,
  second: number,
  carrier: Float64Array,
  plane: Float64Array,
  place: readonly number[],
): [number, number, number] {
  const speed: [number, number, number] = readSpeed(plane, place);
  const length: number = Math.sqrt(flow.x * flow.x + flow.y * flow.y + flow.z * flow.z);
  if (length === 0) return speed;
  const [dx, dy, dz]: readonly number[] = [0, 1, 2].map((axis) => place[axis]! - carrier[axis]!);
  const [ex, ey, ez] = turnVector(carrier, { x: flow.x, y: flow.y, z: flow.z }, 1 / length);
  const share: number = readSize(size, second) *
    (vary?.(
      dx! * ex + dy! * ey + dz! * ez,
      dx! * carrier[4]! + dy! * carrier[7]! + dz! * carrier[10]!,
      second,
    ) ?? 1);
  return [
    speed[0] + share * length * ex,
    speed[1] + share * length * ey,
    speed[2] + share * length * ez,
  ];
}
