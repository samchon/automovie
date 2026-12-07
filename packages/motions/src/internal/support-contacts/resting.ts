import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { ISupportInterval } from "../locomotion/ISupportInterval";
import type { IKey } from "./IKey";

/**
 * A stationary key keeps the same planted goals through compositing: its one
 * posture is written once with each preparation.
 */
export function resting(
  a: IKey,
  b: IKey,
  write: ISupportInterval["write"],
): ISupportInterval {
  if (a.posture !== b.posture) return { write };
  const stationary: IAutoMovieMotionHumanPosture = write(0, a.time);
  return { write: (): IAutoMovieMotionHumanPosture => stationary };
}
