import { turnInto } from "../influence/turnInto";
import type { ILooseCase } from "./ILooseCase";
import { readHinge } from "./readHinge";
import { readSpeed } from "./readSpeed";

/**
 * Read how fast each coordinate of the loose joints changes, radians and metres per second. Those of a joint that
 * came off stand.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param turns The coordinates at this second.
 */
export function readSwings(
  one: ILooseCase,
  states: Float64Array,
  turns: Float64Array,
  second: number,
  side: "left" | "right",
): Float64Array {
  const out: Float64Array = new Float64Array(turns.length);
  for (const joint of one.joints) {
    if (joint.off) continue;
    const { base, link, reading: { shares } } = readHinge(
      one,
      joint,
      states,
      turns,
      second,
      side,
    );
    const [x, y, z]: readonly number[] = readSpeed(base, link).map(
      (value, axis) => link[12 + axis] - value,
    );
    const move: readonly number[] = [
      ...turnInto(base, 0, x, y, z),
      ...turnInto(base, 0, link[15] - base[15], link[16] - base[16], link[17] - base[17]),
    ];
    for (const [k, share] of shares.entries())
      out[joint.first +
      k] =
      share.reduce((
      sum,
      value,
      at,
    ) => sum + value * move[at], 0);
  }
  return out;
}
