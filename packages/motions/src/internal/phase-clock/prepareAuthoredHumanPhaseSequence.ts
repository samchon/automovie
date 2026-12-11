import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { prepareAuthoredHumanPhaseSequenceResult } from "./prepareAuthoredHumanPhaseSequenceResult";

/**
 * Lays out named phases in order on one clock, for an action whose shape is
 * not a single reach (a climb's rungs, a throw's wind-up, stride and
 * release).
 *
 * Use it for every action that is not a single reach. Each phase's name is
 * an instant at its opening second, `start` opens the first and `end` closes
 * the last, so the instants are the running sum of the lengths; mark a
 * first phase `event: false` so it does not repeat `start` as an event. The
 * manner scales the moving phases by its tempo and the `still` phases by its
 * hold factor, as {@link of} does; a `fixed` phase keeps its seconds. A
 * phase with `event: false` is an instant but no event, and each of `names`
 * is one more name for its instant.
 *
 * @param context The action's context, whose performer, manner draws and
 *   tempo time the moving phases.
 * @param props The phases in order.
 * @returns The phases, whose instants are the given names, `start`, `end`
 *   and the added names.
 * @throws {Error} `parameter`: on a repeated or
 *   reserved name (axis `phases[i].name`), a negative length (axis
 *   `phases[i].length`), a scaled `duration` below zero or `reference` at
 *   or below zero (axis `phases[i].length.<field>`), phases of no length
 *   at all (axis `phases`), a name that repeats an instant (axis
 *   `names.<instant>`), or a cycle span that does not close after it opens
 *   (axis `phases[i].length.end`);
 *   `participant` on a cycle span whose entity or cycle the context cannot
 *   read, or whose cycle stops first (axis `phases[i].length`); `parameter`
 *   on a phase pinned to end before it opens (axis `phases[i].length`).
 */
export function prepareAuthoredHumanPhaseSequence<
  Name extends string,
  Alias extends string = never,
>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPhases.ISequence<Name, Alias>,
): IAutoMovieMotionHumanPhases<Name | "start" | "end" | Alias> {
  return requireHumanValidation(prepareAuthoredHumanPhaseSequenceResult(context, props));
}
