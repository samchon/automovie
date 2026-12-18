import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanInterruptRow,
} from "@automovie/interface";

import { defineHumanCutRow } from "../../../../internal/action-cuts/defineHumanCutRow";
import { defineHumanCuts } from "../../../../internal/action-cuts/defineHumanCuts";
import { defineHumanPhaseCut } from "../../../../internal/action-cuts/defineHumanPhaseCut";
import { readHumanCutBlendSeconds } from "../../../../internal/action-cuts/readHumanCutBlendSeconds";

/**
 * Declares where an action may be cut into another: the legal window in the
 * source, how the change runs, where the target is entered and what it keeps.
 *
 * Give the table to the policy of a composition. A cut the table does not
 * declare is refused when the film is compiled.
 */
export namespace AutoMovieMotionHumanCut {
  /**
   * The seconds of a named blend, the default `cut.<name>`.
   *
   * @param name The blend's name.
   * @returns Its seconds.
   */
  export function blend(name: IAutoMovieMotionHumanCut.Blend): number {
    return readHumanCutBlendSeconds(name);
  }

  /**
   * State one cut.
   *
   * A window may name shares of the source, its events or one of its phrase's
   * instants (`fromStroke`). An absent kind is `inertialize` and an absent
   * entry the target's start.
   *
   * @param props The target, the window, the kind, the entry, what the cut
   *   keeps and the blend.
   * @returns The row, without its target.
   */
  export function row(
    props: IAutoMovieMotionHumanCut.IRow,
  ): IAutoMovieMotionHumanInterruptRow {
    return defineHumanCutRow(props);
  }

  /**
   * State an action's cuts, grouped by the action each leads into.
   *
   * Give one target one row per window, and windows that share no moment.
   *
   * @param props The rows.
   * @returns The table.
   */
  export function table(
    props: IAutoMovieMotionHumanCut.ITable,
  ): IAutoMovieMotionHumanActionLaw["interrupts"] {
    return defineHumanCuts(props);
  }

  /**
   * State a cut from one cycle to another at an event both publish.
   *
   * Schedule the source cut at an occurrence of `marker`, for example
   * `until({ type: "event", event: "leftHeelStrike2" })`. The target enters at
   * its earliest matching event. Give the two motions matching support goals at
   * that boundary. Unless stated, the cut keeps the stance foot and takes the
   * `smooth` blend.
   *
   * Follows the shared markers of Unreal Engine Sync Groups and Godot's
   * `AnimationNodeSync` (`8bcb798`, `scene/animation/animation_blend_tree.h`).
   *
   * @param props The target, the marker, the window, the blend and what it keeps.
   * @returns The row for {@link table}.
   */
  export function phase(
    props: IAutoMovieMotionHumanCut.IPhase,
  ): IAutoMovieMotionHumanCut.IRow {
    return defineHumanPhaseCut(props);
  }
}
