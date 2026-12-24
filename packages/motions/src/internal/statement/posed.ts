import type { IAutoMovieInstantReference } from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStance } from "../../primitives/act/IAutoMovieMotionStance";
import type { StatementDraft } from "./StatementDraft";
import { settled } from "./settled";
import { valued } from "./valued";

/**
 * How the body stands at a moment beside its bearings: its root, further frames and free
 * joints. Each wish gives way to those that stand before it.
 */
export function posed(moment: IAutoMovieInstantReference, { root, named, free }: Pick<IAutoMovieMotionStance, "root" | "named" | "free">): readonly StatementDraft[] {
  return [
    ...(root === null ? [] : [settled("root", moment, root)]),
    ...named.map((placing: IAutoMovieMotionPlacing, index: number): StatementDraft => settled(`named${index}`, moment, placing)),
    ...free.map((bend: IAutoMovieMotionBend, index: number): StatementDraft => valued(`free${index}`, moment, bend)),
  ];
}
