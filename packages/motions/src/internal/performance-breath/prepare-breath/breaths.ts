import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieRandom,
} from "@automovie/interface";

import { EXERTION_AMPLITUDE } from "./EXERTION_AMPLITUDE";
import { EXERTION_RATE } from "./EXERTION_RATE";
import type { IBreathKey } from "./IBreathKey";
import type { ICycles } from "./ICycles";
import type { IExertionRead } from "./IExertionRead";
import { INSPIRATION } from "./INSPIRATION";
import { SIGH } from "./SIGH";
import { SIGH_INTERVAL } from "./SIGH_INTERVAL";

/**
 * The lung's turns over a window, at rest at each: the end of every exhalation
 * and the top of every inhalation, tidal breaths above the end of exhalation.
 */
export function breaths(
  window: IAutoMovieMotionHumanLayer.IWindow,
  cycles: ICycles,
  sigh: IAutoMovieRandom,
  exertion: (t: number) => IExertionRead,
  rate: number,
): readonly IBreathKey[] {
  const first: number = Math.floor(cycles.at(window.start));
  const last: number = Math.floor(cycles.at(window.end));
  const keys: IBreathKey[] = [];
  for (let cycle: number = first; cycle <= last; ++cycle) {
    const top: number = cycles.time(cycle + INSPIRATION);
    const driven: number = exertion(top).drive;
    const period: number = 60 / (rate + (EXERTION_RATE - rate) * driven);
    const sighs: boolean =
      sigh.float(Math.max(0, cycle)) < period / SIGH_INTERVAL;
    keys.push(
      { time: cycles.time(cycle), volume: 0 },
      {
        time: top,
        volume:
          (1 + (EXERTION_AMPLITUDE - 1) * driven) * (sighs ? SIGH : 1),
      },
    );
  }
  keys.push({ time: cycles.time(last + 1), volume: 0 });
  return keys;
}
