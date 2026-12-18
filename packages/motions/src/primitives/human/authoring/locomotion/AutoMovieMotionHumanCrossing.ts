import type {
  IAutoMovieMotionHumanCrossingVault,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanTimedOperation,
} from "@automovie/interface";

import { declareStepVault } from "../../../../internal/terrain/declareStepVault";

/**
 * Declares how the body crosses a named fixture on its hands and feet.
 *
 * Keep the body off a fixture it passes without touching, such as a high-jump
 * bar, with `AutoMovieMotionHumanClearance.keep`.
 */
export namespace AutoMovieMotionHumanCrossing {
  /**
   * Cross a low top on one palm and the opposite foot.
   *
   * The free foot passes between the two supports, and both feet land beyond the
   * top before the hand lets go. This is the step vault of London Parkour's Step
   * Vault 02.
   *
   * @param props The top ahead and the bearing hand, the left when absent.
   * @returns The crossing on a clock as long as it takes, which reaches
   *   `palmBearing`, `stepBearing` and `throughLanded` and ends standing.
   * @see https://londonparkour.com/tutorials/step-vault-02/
   */
  export function prepareVault(
    props: IAutoMovieMotionHumanCrossingVault,
  ): IAutoMovieMotionHumanTimedOperation<
    "planting" | "palmBearing" | "stepBearing" | "throughLanded",
    IAutoMovieMotionHumanPartSupport<
      "start" | "palmBearing" | "stepBearing" | "throughLanded" | "end"
    >
  > {
    const operation: IAutoMovieMotionHumanPartSupport<
      "start" | "palmBearing" | "stepBearing" | "throughLanded" | "end"
    > = declareStepVault(props);
    return {
      clock: {
        phases: [
          {
            name: "planting",
            length: { type: "operation", operation, end: "palmBearing" },
            event: false,
          },
          {
            name: "palmBearing",
            length: {
              type: "operation",
              operation,
              start: "palmBearing",
              end: "stepBearing",
            },
          },
          {
            name: "stepBearing",
            length: {
              type: "operation",
              operation,
              start: "stepBearing",
              end: "throughLanded",
            },
          },
          {
            name: "throughLanded",
            length: { type: "operation", operation, start: "throughLanded" },
          },
        ],
      },
      operation,
    };
  }
}
