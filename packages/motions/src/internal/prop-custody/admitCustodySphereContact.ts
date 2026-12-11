import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { UP } from "../reference-frames/UP";

/** A tangent sphere's centre lies one radius out along the surface normal. */
export function admitCustodySphereContact(
  context: IAutoMovieMotionHumanActionContext,
  frame: IAutoMovieRigidTransform,
  impact: IAutoMovieRigidTransform,
  sphere: IAutoMovieMotionPropLaunch.ISphere,
): IAutoMovieMotionHumanDefault.IUse {
  const tolerance: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "contact.point" });
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre),
  );
  const expected: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    impact.position,
    AutoMovieEngineQuaternion.rotateVector(impact.rotation, UP),
    sphere.radius,
  );
  const error: number = AutoMovieEngineVector3.distance(centre, expected);
  if (!(error <= tolerance.value))
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "contact",
      value: error,
      feasible: { kind: "range", minimum: 0, maximum: tolerance.value, unit: "m" },
      reason: "the ball's collider is away from the effector's tangent point",
      fix: "bring the ball and effector together at the authored impact second",
    });
  return tolerance.use;
}
