import type { IAutoMovieInstantReference } from "@automovie/interface";

import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionPose } from "../../primitives/act/IAutoMovieMotionPose";
import type { StatementDraft } from "./StatementDraft";
import { settled } from "./settled";

/**
 * What is wanted of a body at a moment beside its bearings: its root, further frames and the
 * wishes of the author. Each gives way to those that stand before it.
 *
 * @param tag Ending of the ids, where one act states several poses.
 */
export function posed(moment: IAutoMovieInstantReference, { root, named, free }: Omit<IAutoMovieMotionPose, "joints">, tag: string = ""): readonly StatementDraft[] {
  return [
    ...(root === null ? [] : [settled(`root${tag}`, moment, root)]),
    ...named.map((placing: IAutoMovieMotionPlacing, index: number): StatementDraft => settled(`named${index}${tag}`, moment, placing)),
    ...free,
  ];
}
