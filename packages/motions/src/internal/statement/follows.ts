import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInstant,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import { after } from "./after";
import { comes } from "./comes";
import { isMoment } from "./isMoment";

/**
 * A moment that ends something whose length the author states: exactly so many seconds after
 * another moment, a wanted time that grows with a distance, or a moment that something else
 * gives.
 */
export function follows(
  id: string,
  reference: IAutoMovieInstantReference,
  when: AutoMovieMotionWhen,
): Omit<IAutoMovieStagingInstant, "location"> {
  return isMoment(when) || (typeof when === "object" && when.type === "reach")
    ? comes(id, reference, when)
    : after(id, reference, when);
}
