import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import { AutoMovieMotionClosing } from "../../primitives/closing/AutoMovieMotionClosing";
import type { IOwnNames } from "./IOwnNames";
import type { StatementDraft } from "./StatementDraft";

/**
 * The members that close while a thing changes hands: they touch as the new grip has it, have closed
 * as the old one lets go, and stay as long as the grip.
 *
 * @param takes Id of the statement by which the thing changes hands.
 * @param closes `null`, further statements or nobody say it.
 * @param holds How long the new grip holds. `null`, to the end of the staging.
 */
export function closesBehind(
  location: IAutoMovieCompilerLocation | undefined, takes: string, from: IAutoMovieInstantReference, closes: AutoMovieMotionClosing.IGrasp | null, holds: AutoMovieMotionWhen | null,
  { at }: IOwnNames,
): readonly StatementDraft[] {
  return closes === null
    ? []
    : [
        AutoMovieMotionClosing.close({
          ...closes,
          id: "closes",
          location,
          from,
          arrives: at(`${takes}/contact`),
          closes: at(`${takes}/parts`),
          lasts: holds === null || holds === 0 ? holds : at(`${takes}/end`),
        }),
      ];
}
