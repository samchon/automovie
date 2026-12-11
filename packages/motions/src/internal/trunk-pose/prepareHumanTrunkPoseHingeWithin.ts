import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanTrunkPoseWrist } from "./IHumanTrunkPoseWrist";
import { prepareHumanTrunkPoseHingeRangesResult } from "./prepareHumanTrunkPoseHingeRanges";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/**
 * The least hinge about the hip joints' axis that brings every wrist within
 * its reach of its shoulder on a posture, in the closed form `least`
 * describes.
 * Parameter body: The body.
 * Parameter arms: Each wrist's arm in the wrists' order, or null for a wrist
 * that brings the place it is carried from.
 * Parameter subject: The performer, for the refusal.
 * Parameter field: The refused field's axis.
 * Returns: The stage of the posture hinged; its reader gives the hinge,
 * degrees, at least 0, from the wrists, each with its arm and, optionally, the
 * shoulder-to-wrist distance it may use.
 * `reach` on `field` when no hinge within the hip's remaining flexion
 * reaches every wrist.
 */
export function prepareHumanTrunkPoseHingeWithin(
  body: IAutoMovieMotionHumanBody,
  arms: readonly (AutoMovieHumanSide | null)[],
  subject: string,
  field: string,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (wrists: readonly IHumanTrunkPoseWrist[]) => number {
  const within: ReturnType<typeof prepareHumanTrunkPoseHingeWithinResult> =
    prepareHumanTrunkPoseHingeWithinResult(body, arms, subject, field);
  return (posture) => {
    const hinge: ReturnType<typeof within> = within(posture);
    return (wrists): number => requireHumanValidation(hinge(wrists));
  };
}

/** Admit the least hinge that reaches all of the stated goals. */
export function prepareHumanTrunkPoseHingeWithinResult(
  body: IAutoMovieMotionHumanBody,
  arms: readonly (AutoMovieHumanSide | null)[],
  subject: string,
  field: string,
): (posture: IAutoMovieMotionHumanPosture) => (
  wrists: readonly IHumanTrunkPoseWrist[],
  filmTime?: number,
) => IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const within: ReturnType<typeof prepareHumanTrunkPoseHingeRangesResult> =
    prepareHumanTrunkPoseHingeRangesResult(body, arms, subject, () => field);
  return (posture) => {
    const ranges: ReturnType<typeof within> = within(posture);
    return (wrists, filmTime): IAutoMovieResult<number, IAutoMovieMotionError, null> => {
      const admitted: ReturnType<typeof ranges> = ranges(wrists, filmTime);
      return admitted.success ? { ...admitted, value: admitted.value[0]![0] } : admitted;
    };
  };
}
