import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightCase } from "./IFlightCase";
import { boundMove } from "./boundMove";
import { readGap } from "./readGap";

/** Greatest number of poses. */
const MOST: number = 4_096;

/** Share of the wanted gap and of the error of a distance that may be missing. */
const NEAR: number = 1 / 1_048_576;

/**
 * Find the first second at which the body is so far from a solid.
 *
 * A gap grows no faster than both sides move. So each step goes as far as the missing part
 * of the gap allows, and the second is not passed over.
 *
 * @param gap Metres.
 * @returns The second, or `null` when it stays nearer until `to`.
 */
export function findParting(
  given: IFlightCase,
  move: AutoMoviePhysicsInfluencePreparing.IMove,
  solid: number,
  from: number,
  to: number,
  gap: number,
): IAutoMovieStagingResult<number | null> {
  const { links, solids, distance } = given;
  const reach = (link: number): number => {
    const [x, y, z, radius] = links!.balls.subarray(4 * link, 4 * link + 4);
    return radius + Math.sqrt(x * x + y * y + z * z);
  };
  const [own, other]: [number, number] = [reach(0), reach(solid + 1)];
  let now: number = from;
  for (let count: number = 0; count < MOST; ++count) {
    const read = readGap(given, move, solid, now);
    if (!read.success) return read;
    const rest: number = gap - read.value.gap;
    if (rest <= NEAR * (gap + distance)) return { success: true, value: now };
    if (now >= to) break;
    let length: number = to - now;
    for (;;) {
      const [way, turn] = boundMove(move, now, now + length);
      const [side, tilt] = boundMove(solids[solid], now, now + length);
      const travel: number = way + own * turn + side + (tilt === 0 ? 0 : other * tilt);
      if (travel <= rest) break;
      length = Math.min(length / 2, (length * rest) / travel);
    }
    if (now + length === now) break;
    now = Math.min(to, now + length);
  }
  return { success: true, value: null };
}
