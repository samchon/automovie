import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { ILabelled } from "./ILabelled";
import type { IOwnNames } from "./IOwnNames";
import { comes } from "./comes";

/** The `end` of an act after one of its moments. With `null` the act stays open and has none. */
export function lasts(
  after: string,
  when: AutoMovieMotionWhen | null,
  { at }: IOwnNames,
): ILabelled.IMoments {
  return when === null
    ? { moments: [], end: null }
    : { moments: [comes("end", at(after), when)], end: at("end") };
}
