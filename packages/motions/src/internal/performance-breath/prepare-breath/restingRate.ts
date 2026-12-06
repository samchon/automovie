import type { IAutoMovieRandom } from "@automovie/interface";

import { BAND } from "./BAND";

/**
 * A performer's resting breaths a minute: N(15, 2) truncated to the adult band
 * by redrawing, up to 16 tries, then the band's middle.
 */
export function restingRate(random: IAutoMovieRandom): number {
  for (let k: number = 0; k < 16; k++) {
    const u: number = Math.max(1e-12, random.float(2 * k));
    const v: number = random.float(2 * k + 1);
    const rate: number =
      15 + 2 * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    if (rate >= BAND[0] && rate <= BAND[1]) return rate;
  }
  return (BAND[0] + BAND[1]) / 2;
}
