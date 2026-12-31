import type { IAutoMovieVector3 } from "@automovie/interface";

import { FRAME } from "./FRAME";
import type { IFluidPull } from "./IFluidPull";
import { actsAt } from "./actsAt";
import { readAcceleration } from "./readAcceleration";

/**
 * Prepare what pulls a fluid around a body: gravity and the fields.
 *
 * @param until End of the time that is asked.
 * @returns What reads the frames of all fields at a second once, and gives the acceleration at a place
 *   around a link, as the mean over a ball of fluid with a radius in metres. The next call writes over that answer.
 */
export function preparePull(
  gravity: IAutoMovieVector3,
  pulls: readonly IFluidPull[],
  until: number,
): (
  second: number,
  links: readonly Float64Array[],
) => (link: number, place: readonly number[], ball: number) => [number, number, number] {
  const frames: readonly Float64Array[] = pulls.map(() => new Float64Array(FRAME));
  const sum: [number, number, number] = [0, 0, 0];
  return (second, links) => {
    const acting: readonly boolean[] = pulls.map(({ during, read }, index) => {
      if (!actsAt(during, second, until)) return false;
      read(second, links, frames[index]!);
      return true;
    });
    return (link, place, ball) => {
      sum[0] = gravity.x;
      sum[1] = gravity.y;
      sum[2] = gravity.z;
      for (const [index, { law, links: reached }] of pulls.entries()) {
        if (!acting[index] || !reached.has(link)) continue;
        const value: readonly number[] = readAcceleration(law, second, frames[index]!, place, ball);
        sum[0] += value[0]!;
        sum[1] += value[1]!;
        sum[2] += value[2]!;
      }
      return sum;
    };
  };
}
