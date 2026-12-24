import {
  AutoMovieGeometryViolationCollector,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerInspection,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitJointAxes } from "../xpbd/admitJointAxes";
import { jointCoordinates } from "../xpbd/jointCoordinates";
import { placementError } from "./placementError";

export const measureJointLimits: IAutoMovieCompilerInspection["jointLimits"] = (
  joint,
  parent,
  child,
) => {
  type Axis = IAutoMoviePhysicalJointAxis["axis"];
  const axes: Axis[] = ["x", "y", "z"];
  const { order } = joint;
  const issues = new AutoMovieGeometryViolationCollector();
  for (
    const { rotation } of
    [parent, child, joint.parentFrame, joint.childFrame]
  )
    issues.unitQuaternion(joint.id, rotation, "joint frame");
  if (issues.items.length || !admitJointAxes(joint))
    return { success: false, value: null, errors: [
      placementError(joint.id, joint.axes, "unit frames and distinct ordered axes with limits in radians"),
    ] };
  if (joint.range || joint.swingTwist)
    return { success: false, value: null, errors: [
      placementError(joint.id, null, "independent angular bounds for per-axis violations of a joint"),
    ] };
  const a: IAutoMovieQuaternion = Q.multiply(
    parent.rotation,
    joint.parentFrame.rotation,
  );
  const b: IAutoMovieQuaternion = Q.multiply(
    child.rotation,
    joint.childFrame.rotation,
  );
  const q: IAutoMovieQuaternion = Q.normalize(Q.multiply(Q.inverse(a), b));
  const angles: IAutoMovieVector3 = jointCoordinates(q, order);
  return {
    success: true,
    value: axes.map((axis) => {
      const angle: number = angles[axis];
      const limit: IAutoMoviePhysicalJointAxis | undefined = joint.axes.find(
        (row) => row.axis === axis,
      );
      const minimum: number = limit?.minimum ?? 0;
      const maximum: number = limit?.maximum ?? 0;
      const violation: number = angle < minimum
        ? Math.min(minimum - angle, 2 * Math.PI + angle - maximum)
        : angle > maximum
          ? Math.min(angle - maximum, 2 * Math.PI - angle + minimum)
          : 0;
      return { axis, angle, violation };
    }),
  };
};
