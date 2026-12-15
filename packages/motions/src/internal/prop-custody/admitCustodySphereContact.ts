import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { UP } from "../reference-frames/UP";

/** A tangent sphere's centre lies one radius out along the surface normal. */
export function admitCustodySphereContact(
  context: IAutoMovieMotionHumanActionContext,
  frame: IAutoMovieRigidTransform,
  impact: IAutoMovieRigidTransform,
  sphere: IAutoMovieMotionPropLaunch.ISphere,
  filmTime: number,
): IAutoMovieResult<IAutoMovieMotionHumanDefault.IUse, IAutoMovieMotionError, null> {
  const tolerance: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "contact.point" });
  const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    frame.position,
    AutoMovieCoreQuaternion.rotateVector(frame.rotation, sphere.centre),
  );
  const expected: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    impact.position,
    AutoMovieCoreQuaternion.rotateVector(impact.rotation, UP),
    sphere.radius,
  );
  const error: number = AutoMovieCoreVector3.distance(centre, expected);
  if (!(error <= tolerance.value))
    return refuseHumanMotion({
      kind: "reach",
      axis: "contact",
      value: error,
      feasible: { kind: "range", minimum: 0, maximum: tolerance.value, unit: "m" },
      reason: "the ball's collider is away from the effector's tangent point",
      fix: "bring the ball and effector together at the authored impact second",
    }, filmTime, centre);
  return { success: true, value: tolerance.use };
}
