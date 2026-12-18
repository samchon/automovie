import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLeadAnimal,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { CARRIED_HANDS } from "../../internal/carrier/CARRIED_HANDS";
import { handleGrip } from "../../internal/carrier/handleGrip";
import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";

/** Handler motions that read an independently planned digital animal. */
export namespace AutoMovieMotionHumanAnimalLeading {
  /**
   * Close one hand on an animal's live lead site over an authored walk.
   *
   * The arm follows the material frame at each film second and releases on
   * the authored clock. The grip leaves the animal on its own motion plan.
   * The carrier keeps the actor's base and other arm.
   *
   * Events: `grip` (decisive) at the end of acquisition, `release` as the
   * hand starts returning, and the material grasp's closure and opening events.
   *
   * @param context The handler, staged moving animal, lead site and clock.
   * @returns The single-arm overlay and its non-carrying grip.
   * @mechanics delegated
   */
  export function leadAnimal(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLeadAnimal>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const {
      hand,
      on,
      point = "lead",
      duration,
      transition,
    }: IAutoMovieMotionHumanLeadAnimal = context.params;
    return CARRIED_HANDS(context, {
      timing: {
        phases: [
          { name: "approach", length: transition, fixed: true, event: false },
          {
            name: "hold",
            length: AutoMovieMotionCompiler.measure({ kind: "plateau", duration, transition }),
            fixed: true,
            event: false,
          },
          { name: "letGo", length: transition, fixed: true, event: false },
        ],
      },
      groups: [
        [
          handleGrip(on, point, hand, {
            time: "hold",
            release: "letGo",
            back: "end",
            recourse: [],
          }),
        ],
      ],
      decisive: "grip",
    });
  }
}
