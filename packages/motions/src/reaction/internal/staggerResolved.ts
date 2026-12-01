import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBalanceCentre } from "../../compose/internal/humanBalanceCentre";
import { HumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { fitHumanPosture } from "../../posture/internal/fitHumanPosture";
import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";

/*
 * Prepare the poses a stagger's plan reads at its samples: the arms' carriage
 * reads the sample's posture, and each balance pass reads that posture again
 * with the arms let out, or with the root shifted, resolved plainly.
 * Parameter body: The body.
 * Returns: The sample readers.
 */
export function prepareStaggerResolved(
  body: IAutoMovieMotionHumanBody,
): staggerResolved.IReader {
  return {
    carriage: (
      posture: IAutoMovieMotionHumanPosture,
    ): Record<AutoMovieHumanSide, number> => {
      const assembled: IAutoMovieMotionHumanPosture.IAssembled =
        assembleHumanPosture(body, posture);

      const seeded: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        fitHumanPosture(body, assembled, undefined, undefined, {
          assembled: true,
        });
      const cleared: IAutoMovieMotionHumanPosture = HumanArmSwing(
        body,
        posture,
        ["left", "right"],
        undefined,
        seeded.pose,
      );

      // The let-out the swing adds over what the posture writes
      // (`HumanArmSwing.carriage` for one instant).
      function added(side: AutoMovieHumanSide): number {
        return Math.max(
          0,
          (cleared.joints[`${side}UpperArm`]?.[1] ?? 0) -
            (posture.joints[`${side}UpperArm`]?.[1] ?? 0),
        );
      }
      return { left: added("left"), right: added("right") };
    },
    centre: (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
      humanBalanceCentre(body, posture),
  };
}

/*
 * The reader's type.
 */
export namespace staggerResolved {
  /*
   * A stagger plan's sample readers.
   */
  export interface IReader {
    /*
     * Each arm's added abduction that keeps it clear in the sample's posture,
     * degrees (`HumanArmSwing.carriage` at one instant).
     */
    carriage(
      posture: IAutoMovieMotionHumanPosture,
    ): Record<AutoMovieHumanSide, number>;

    /*
     * The whole-body centre of mass of a posture of the sample, world metres
     * (`humanBalanceCentre`).
     */
    centre(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3;
  }
}
