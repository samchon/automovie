import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBalanceCentre } from "../../compose/internal/prepareHumanBalanceCentre";
import { prepareHumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { prepareFitHumanPosture } from "../../posture/internal/prepareFitHumanPosture";
import { prepareAssembleHumanPosture } from "../../posture/internal/assembleHumanPosture";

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
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const fit: ReturnType<typeof prepareFitHumanPosture> =
    prepareFitHumanPosture(body);
  const clear: ReturnType<typeof prepareHumanArmSwing> =
    prepareHumanArmSwing(body, ["left", "right"]);
  const centre: ReturnType<typeof prepareHumanBalanceCentre> =
    prepareHumanBalanceCentre(body);
  return {
    carriage: (
      posture: IAutoMovieMotionHumanPosture,
      before: IStaggerResolvedSeeds | undefined,
    ): IStaggerResolvedCarriage => {
      const assembled: IAutoMovieMotionHumanPosture.IAssembled =
        assemble(posture);

      // The sample before's seeds start this sample's swept fits.
      const seeded: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        fit(assembled, undefined, { incumbents: before });
      const cleared: IAutoMovieMotionHumanPosture = clear(posture, seeded.pose);

      // The let-out the swing adds over what the posture writes
      // (`HumanArmSwing.carriage` for one instant).
      function added(arm: "leftUpperArm" | "rightUpperArm"): number {
        return Math.max(
          0,
          (cleared.joints[arm]?.[1] ?? 0) - (posture.joints[arm]?.[1] ?? 0),
        );
      }
      return {
        need: { left: added("leftUpperArm"), right: added("rightUpperArm") },
        seeds: seeded.seeds,
      };
    },
    centre,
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
     * degrees (`HumanArmSwing.carriage` at one instant), with the seeds of its
     * fits for the next sample to start from.
     */
    carriage(
      posture: IAutoMovieMotionHumanPosture,
      before: IStaggerResolvedSeeds | undefined,
    ): IStaggerResolvedCarriage;

    /*
     * The whole-body centre of mass of a posture of the sample, world metres
     * (`humanBalanceCentre`).
     */
    centre(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3;
  }
}

/*
 * The seeds of a sample's swept fits.
 */
type IStaggerResolvedSeeds =
  IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];

/*
 * A sample's let-out of each arm and the seeds of its fits.
 */
type IStaggerResolvedCarriage = {
  need: Record<AutoMovieHumanSide, number>;
  seeds: IStaggerResolvedSeeds;
};
