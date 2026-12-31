import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInterval,
} from "@automovie/interface";

import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionPose } from "../../primitives/act/IAutoMovieMotionPose";
import type { StatementDraft } from "./StatementDraft";
import { settled } from "./settled";

/**
 * What is wanted of a body at a moment or over a time beside its bearings: its root, further
 * frames and the wishes of the author. Each gives way to those that stand before it.
 *
 * @param tag Ending of the ids, where one act states several poses.
 * @param from When root and frames set out for it. Without one they may do so before the act.
 */
export function posed(
  when: IAutoMovieInstantReference | IAutoMovieStagingInterval,
  { root, named, free }: Omit<IAutoMovieMotionPose, "joints">,
  tag: string = "",
  from?: IAutoMovieInstantReference,
  omitAtArrival?: true,
  rootFrom: IAutoMovieInstantReference | null | undefined = from,
): readonly StatementDraft[] {
  return [
    ...(root === null ? [] : [settled(`root${tag}`, when, root, rootFrom ?? undefined, omitAtArrival)]),
    ...named.map((
      placing: IAutoMovieMotionPlacing,
      index: number,
    ): StatementDraft => settled(`named${index}${tag}`, when, placing, from, omitAtArrival)),
    ...free,
  ];
}
