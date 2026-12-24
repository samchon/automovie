import { readPoint } from "../influence/readPoint";
import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import { readMover } from "./readMover";
import { readTies } from "./readTies";
import { turnBetween } from "./turnBetween";
import { turnVectorBy } from "./turnVectorBy";

/**
 * Place every point where it would hang at a second if it had no inertia.
 *
 * It lies where its links carry the rest shape. Beyond that it turns about the point that holds it, by its share, until what
 * was down in the rig is down in the world.
 *
 * @param base Rest places of all points at that second.
 */
export function hangPoints(
  one: ILooseCase,
  { links, points }: ILooseLag,
  base: Float64Array,
  second: number,
  side: "left" | "right",
): Float64Array {
  const { movers, props: { gravity: { x, y, z } }, masses } = one;
  const out: Float64Array = new Float64Array(3 * masses.length);
  readTies(one, second, side, out, null);
  const weight: number = Math.sqrt(x * x + y * y + z * z);
  const frames: readonly Float64Array[] = links.map(({ mover, root }) =>
    readMover(movers[mover], root, second, side),
  );
  const turns: readonly (readonly number[])[] = frames.map((frame) => (weight > 0
    ? turnBetween(turnVector(frame, { x: 0, y: -1, z: 0 }, 1), [x / weight, y / weight, z / weight])
    : [0, 0, 0, 1]));
  function carry(link: number, point: number): readonly number[] {
    return readPoint(frames[link], 0, { x: base[3 * point], y: base[3 * point + 1], z: base[3 * point + 2] });
  }
  for (const { point, carriers, hang } of points) {
    const place: number[] = [0, 0, 0];
    for (const { link, seat, share } of carriers) {
      const own: readonly number[] = carry(link, point);
      if (seat === point) {
        for (let axis: number = 0; axis < 3; ++axis) place[axis] += share * own[axis];
        continue;
      }
      const from: readonly number[] = carry(link, seat);
      const way: readonly number[] = turnVectorBy(
        partOf(turns[link], hang),
        own.map((value, axis) => value - from[axis]),
      );
      for (let axis: number = 0; axis < 3; ++axis)
        place[axis] += share * (out[3 * seat + axis] + way[axis]);
    }
    out.set(place, 3 * point);
  }
  return out;
}

/** Take a share of a turn about its axis. */
function partOf([x, y, z, w]: readonly number[], share: number): readonly number[] {
  const size: number = Math.sqrt(x * x + y * y + z * z);
  if (size === 0) return [0, 0, 0, 1];
  const half: number = share * Math.atan2(size, w);
  const sine: number = Math.sin(half) / size;
  return [sine * x, sine * y, sine * z, Math.cos(half)];
}
