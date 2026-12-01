import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanResolveHumanPosture, IAutoMoviePoseResolution } from "@automovie/interface";
import type { IHumanPostureRoute } from "./IHumanPostureRoute";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import { fitHumanPosture } from "./fitHumanPosture";
import { assembleHumanPosture } from "./assembleHumanPosture";
import { humanPostureRawEligible } from "./humanPostureRawEligible";

/*
 * Solve authoring at this explicit preparation boundary. The authoring is a
 * value: the caller does not change it once it is prepared, so the
 * preparation keeps it as given, and its public pose is the solve's own,
 * equally a value.
 * Parameter body: The performer's body.
 * Parameter posture: The authoring.
 * Parameter policy: The limb fits' solver policy: a free curve's target is
 * solved by the continuous one; ordinary when absent.
 * Parameter near: Each limb's nearby fit to continue; none when absent.
 * Parameter resolution: Optional FK reader or getter of the same evaluation.
 * Returns: The preparation.
 */
export function humanPosturePreparationPrepare(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  policy: IHumanPostureRoute["policy"] = "ordinary",
  near: IAutoMovieMotionHumanResolveHumanPosture.INear = {},
  resolution?: IAutoMoviePoseResolution.ISource,
): IHumanPosturePreparationPrepared {
  const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    fitHumanPosture(
      body,
      assembleHumanPosture(body, posture),
      near,
      resolution,
      undefined,
      { assembled: true, policy },
    );
  return {
    pose: solved.pose,
    source: {
      body,
      raw: posture,
      solved,
      placeable: humanPostureRawEligible(posture),
    },
  };
}
