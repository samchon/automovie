import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInstant,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import { at } from "./at";
import { comes } from "./comes";

/** The `end` of an act after one of its moments. With `null` the act stays open and has none. */
export function lasts(
  after: string,
  when: AutoMovieMotionWhen | null,
): { readonly moments: readonly Omit<IAutoMovieStagingInstant, "location">[]; readonly end: IAutoMovieInstantReference | null } {
  return when === null
    ? { moments: [], end: null }
    : { moments: [comes("end", at(after), when)], end: at("end") };
}
