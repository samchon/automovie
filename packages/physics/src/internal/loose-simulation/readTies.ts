import { FRAME } from "../influence/FRAME";
import { readPoint } from "../influence/readPoint";
import type { ILooseCase } from "./ILooseCase";
import { readMover } from "./readMover";

/** Write the points that links carry, with the speed that their links give them. */
export function readTies(
  { ties, movers }: ILooseCase,
  second: number,
  side: "left" | "right",
  places: Float64Array,
  speeds: Float64Array | null,
): void {
  const frames: Map<number, Float64Array> = new Map();
  for (const { point, mover, at } of ties) {
    const frame: Float64Array = frames.get(mover) ??
      readMover(movers[mover], null, second, side);
    frames.set(mover, frame);
    const place: [number, number, number] = readPoint(frame, 0, at);
    places.set(place, 3 * point);
    if (!speeds) continue;
    const [x, y, z]: readonly number[] = place.map(
      (one, axis) => one - frame[axis],
    );
    const [wx, wy, wz]: [number, number, number] = [
      frame[FRAME - 3],
      frame[FRAME - 2],
      frame[FRAME - 1],
    ];
    speeds.set(
      [
        frame[12] + wy * z - wz * y,
        frame[13] + wz * x - wx * z,
        frame[14] + wx * y - wy * x,
      ],
      3 * point,
    );
  }
}
