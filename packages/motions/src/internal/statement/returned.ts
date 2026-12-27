import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
} from "@automovie/interface";

import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import type { IOwnNames } from "./IOwnNames";
import type { StatementDraft } from "./StatementDraft";
import { brought } from "./brought";
import { comesLast } from "./comesLast";

/** Ends that go back after an act, and the `end` that comes with the last of them. */
export function returned(
  location: IAutoMovieCompilerLocation | undefined,
  from: IAutoMovieInstantReference,
  returns: readonly AutoMovieMotionReach.IThrough.IPlace[],
  { at }: IOwnNames,
): { readonly end: StatementDraft; readonly way: readonly StatementDraft[] } {
  return {
    end: comesLast("end", [
      from,
      ...returns.map((_: AutoMovieMotionReach.IThrough.IPlace, index: number) => at(`way/returns${index}/arrival`)),
    ]),
    way: returns.map(
      (
        place: AutoMovieMotionReach.IThrough.IPlace,
        index: number,
      ): StatementDraft =>
        brought(`returns${index}`, location, from, place),
    ),
  };
}
