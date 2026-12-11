import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HUMAN_TARGET_DEFAULTS } from "../reference-frames/HUMAN_TARGET_DEFAULTS";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { prepareResolveHumanTarget } from "../reference-frames/prepareResolveHumanTarget";
import { isHumanTargetTrunk } from "../trunk-pose/isHumanTargetTrunk";

/**
 * A region of a target as a frame: a person's region or a prop's point through
 * the context's aim, a trunk or head region of the performer on the posture,
 * and a limb region of the performer on the entry pose, which a touch that does
 * not move that limb leaves where it was.
 * Parameter context: The action's context.
 * Parameter target: The target.
 * Returns: The reader of the point and the outward normal at film seconds, on
 * the posture so far and the bones to read a region off the trunk on (the entry
 * pose's, or the posture's own), read only for such a region.
 */
export function prepareTouchRegionFrame(
  context: Pick<IAutoMovieMotionHumanActionContext, "prepareAim" | "body">,
  target: IAutoMovieMotionTarget,
): (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
  bones: IAutoMovieResolvedBones,
) => Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal"> {
  if (target.kind === "self") {
    const frame: IAutoMovieHumanoidSurfaces.IFrame =
      context.body.surfaces.regions[target.region];
    if (!isHumanTargetTrunk(frame.bone)) {
      const bone: number = AutoMovieEngineBoneIndex[frame.bone];
      const place: (
        bone: IAutoMovieResolvedBone,
      ) => IAutoMovieHumanoidSurfaces.IPlaceResult =
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          frame,
        );
      // The bones are read only here, so a region on the trunk never reads
      // them.
      return (
        _t: number,
        _posture: IAutoMovieMotionHumanPosture,
        bones: IAutoMovieResolvedBones,
      ): Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal"> => {
        const placed: IAutoMovieHumanoidSurfaces.IPlaceResult = place(
          bones[bone]!,
        );
        return { point: placed.point, normal: placed.normal };
      };
    }
  }
  const resolve: ReturnType<typeof prepareResolveHumanTarget> = prepareResolveHumanTarget(
    context,
    target,
    HUMAN_TARGET_DEFAULTS.ahead,
  );
  return (t: number, posture: IAutoMovieMotionHumanPosture): Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal"> =>
    requireHumanValidation(resolve(t, posture));
}
