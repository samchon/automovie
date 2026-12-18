import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { JUGGLING_CUTS } from "../../../internal/juggling/JUGGLING_CUTS";
import { performLayered } from "../../../internal/layered-action/performLayered";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";

/** Toss juggling on an authored action clock. */
export namespace AutoMovieMotionHumanJuggling {
  /** A siteswap pattern and the time set aside to enter and perform it. */
  export interface IParams extends Omit<
    IAutoMovieMotionHumanCustody.IJuggle,
    "phases" | "start"
  > {
    /** Seconds before the first throw. */
    prepare: number;

    /** Seconds from the first throw through the final catch or release. */
    perform: number;
  }

  /**
   * Juggle staged props across both hands.
   *
   * Name the held props in first-release order. The first throw is at
   * `juggling`. The siteswap keeps its own throw and catch cues. The decisive
   * `relax` cue and the cut are at the end of the authored juggling window.
   *
   * @param context The performer, staged props, pattern and phase lengths.
   * @returns The juggled pattern.
   */
  export function juggle(
    context: IAutoMovieMotionHumanActionContext<IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { prepare, perform, ...pattern }: IParams = context.params;
    return performLayered<"start" | "prepare" | "juggling" | "relax" | "end">(
      context,
      {
        timing: {
          phases: [
            { name: "prepare", length: prepare, fixed: true, event: false },
            { name: "juggling", length: perform, fixed: true, event: false },
          ],
          names: { end: "relax" },
        },
        limbs: [
          AutoMovieMotionHumanCustody.juggle({ ...pattern, start: "juggling" }),
        ],
        family: "juggle",
        decisive: "relax",
        interrupts: JUGGLING_CUTS,
      },
    );
  }
}
