import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInstant,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import { after as later } from "./after";
import { at } from "./at";
import { comes } from "./comes";

/** The `end` of an act after one of its moments. With `null` the act stays open and has none. */
export function lasts(
  after: string,
  when: AutoMovieMotionWhen | null,
): { readonly moments: readonly Omit<IAutoMovieStagingInstant, "location">[]; readonly end: IAutoMovieInstantReference | null } {
  return when === null
    ? { moments: [], end: null }
    : {
        moments: [
          when === 0
            ? later("end", at(after), 0)
            : comes("end", at(after), when),
        ],
        end: at("end"),
      };
}
