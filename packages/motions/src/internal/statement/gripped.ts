import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
} from "@automovie/interface";

import { AutoMovieMotionClosing } from "../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../primitives/contact/AutoMovieMotionContact";
import type { IOwnNames } from "./IOwnNames";
import type { StatementDraft } from "./StatementDraft";
import { UNSTATED } from "./UNSTATED";

/** Several holders that take hold together, each with the members that close behind it. */
export function gripped(
  location: IAutoMovieCompilerLocation | undefined,
  grips: readonly AutoMovieMotionClosing.IGrip[],
  { contact, closed, until }: {
    readonly contact: IAutoMovieInstantReference;
    readonly closed: IAutoMovieInstantReference;

    /** Until when one of them holds, by its index. `null`, to the end of the staging. */
    readonly until: (index: number) => IAutoMovieInstantReference | null;
  },
  { at }: IOwnNames,
): readonly StatementDraft[] {
  return grips.flatMap((
    { grip, closes }: AutoMovieMotionClosing.IGrip,
    index: number,
  ): readonly StatementDraft[] => [
    AutoMovieMotionContact.hold({ ...grip, id: `grips${index}`, location, from: at("begin"), arrives: contact, lasts: until(index), stance: UNSTATED }),
    ...(closes === null ? [] : [AutoMovieMotionClosing.close({ ...closes, id: `closes${index}`, location, from: at("begin"), arrives: contact, closes: closed, lasts: until(index) })]),
  ]);
}
