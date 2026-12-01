import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanSelectiveSetDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../chain/AutoMovieMotionHumanChain";
import { planSelectiveSetDown } from "../handling/internal/planSelectiveSetDown";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/** Stage one hand retaining one small item while setting down another. */
export namespace AutoMovieMotionHumanSelectiveSetDown {
  /**
   * Prepare the episode's law and the performer's chain.
   *
   * The hand pinches the selected item pad to pad between thumb and index,
   * stores the retained item against the palm under the ring and little
   * fingers' pads, then sets the selected item flush on the table mark and
   * opens only the pinch. Each grip is a reach to grasp and the placement a
   * loaded transport, each planned as the arm's own trajectory clear of the
   * table. Each item is taken under whichever turn of its box maps the box
   * onto itself the working arm holds, the landing is the least turn that lays
   * one of the item's faces flat on the mark, and a mark past the arm's reach
   * inclines the trunk toward it. Its events are `selectedGrip`,
   * `retainedGrip`, `settled` and `release`, under the episode's id. The
   * retained item stays held into the next action.
   *
   * @param input The performer, hand, both items and the receiving tabletop.
   * @returns The chain and the law to register with the performance.
   * @throws {AutoMovieMotionHumanRefusal} When the id or performer is empty.
   *   Planning refuses an occupied hand, unfit or touching items, a moving or
   *   articulated table, an item the working arm reaches under no turn of its
   *   box, or a mark the arm and trunk cannot bring the selected item down
   *   flush on.
   */
  export function stage(
    input: IAutoMovieMotionHumanSelectiveSetDown.IStage,
  ): AutoMovieMotionHumanSelectiveSetDown.IStaged {
    if (input.id.trim().length === 0 || input.performer.trim().length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "selectiveSetDown.id",
        value: input.id,
        reason: "the episode needs an id and a performing subject",
        fix: "give the tabletop episode and its performer distinct names",
      });
    const stage: IAutoMovieMotionHumanSelectiveSetDown.IStage = {
      ...input,
      selected: { ...input.selected },
      retained: { ...input.retained },
      table: { ...input.table, mark: { ...input.table.mark } },
    };
    const name: string = `selectiveSetDown/${stage.id}`;
    const law: IAutoMovieMotionHumanActionLaw = {
      name,
      interrupts: {},
      plan: (
        context: IAutoMovieMotionHumanActionContext,
      ): IAutoMovieMotionHumanActionPlan =>
        planSelectiveSetDown(context, stage),
    };
    return {
      law,
      chain: AutoMovieMotionHumanChain.subject(stage.performer).registered(
        name,
        {},
        stage.id,
      ),
    };
  }

  /** The staged episode. */
  export interface IStaged {
    /** The performer's chain playing the episode; append later actions to it. */
    chain: AutoMovieMotionHumanChain;

    /** The law to register with the performance. */
    law: IAutoMovieMotionHumanActionLaw;
  }
}
