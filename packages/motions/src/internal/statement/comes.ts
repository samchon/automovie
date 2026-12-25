import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInstant,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import { isMoment } from "./isMoment";

/**
 * A moment that is not before another one: a wanted time after it, or a moment that
 * something else gives.
 */
export function comes(
  id: string,
  after: IAutoMovieInstantReference,
  when: AutoMovieMotionWhen,
): Omit<IAutoMovieStagingInstant, "location"> {
  return isMoment(when)
    ? {
        type: "instant",
        id,
        bounds: [
          { after, least: 0 },
          { after: when, least: 0, most: 0 },
        ],
      }
    : { type: "instant", id, bounds: [{ after, least: 0, prefers: when }] };
}
