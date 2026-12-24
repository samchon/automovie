import type {
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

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
   * @param props The staged props, pattern and phase lengths.
   */
  export function juggle(props: IParams): IAutoMovieMotionHumanPlay {
    const { prepare, perform, ...pattern } = props;
    return {
      name: "juggle",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [
          {
            type: "input",
            name: "pattern",
            operation: "custodyJuggle",
            over: ["base"],
          },
        ],
        policy: {
          decisive: "relax",
          interrupts: {
            any: [
              {
                window: { start: "relax", end: 1 },
                kind: "inertialize",
                entry: 0,
              },
            ],
          },
        },
      },
      binding: {
        family: "juggle",
        timing: {
          phases: [
            { name: "prepare", length: prepare, fixed: true, event: false },
            { name: "juggling", length: perform, fixed: true },
          ],
          names: { end: "relax" },
        },
        operands: {
          pattern: AutoMovieMotionHumanCustody.juggle({
            ...pattern,
            start: "juggling",
          }),
        },
      },
    };
  }
}
