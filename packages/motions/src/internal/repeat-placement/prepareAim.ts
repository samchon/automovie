import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILocal } from "./ILocal";
import { turned } from "./turned";

/**
 * Intersect the offset ray with the sphere about the wrist through the target
 * (ozz-animation 744eb9d99f60, IKAimJob, ComputeOffsettedForward). A hand
 * turning about the wrist preserves that radius. Only an intersection ahead
 * of the effector can point at a distinct target.
 */
export function prepareAim(
  point: ILocal,
  axis: IAutoMovieVector3,
): (
  goal: IAutoMovieHumanLimbGoal,
  target: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal | undefined {
  const forward = AutoMovieCoreVector3.normalize(
    AutoMovieCoreQuaternion.rotateVector(point.rotation, axis),
  );
  const along = AutoMovieCoreVector3.dot(point.position, forward);
  const perpendicular = AutoMovieCoreVector3.addScaled(
    point.position,
    forward,
    -along,
  );
  const minimum = AutoMovieCoreVector3.length(perpendicular);
  return (goal, target) => {
    const offset = AutoMovieCoreVector3.subtract(target, goal.point);
    const radius = AutoMovieCoreVector3.length(offset);
    if (!(radius > 0 && radius >= minimum)) return undefined;
    const projection = Math.sqrt((radius - minimum) * (radius + minimum));
    if (!(projection > along)) return undefined;
    const rotation = goal.rotation ?? AutoMovieCoreQuaternion.identity();
    const source = AutoMovieCoreVector3.normalize(
      AutoMovieCoreQuaternion.rotateVector(
        rotation,
        AutoMovieCoreVector3.addScaled(perpendicular, forward, projection),
      ),
    );
    const destination = AutoMovieCoreVector3.normalize(offset);
    const cross = AutoMovieCoreVector3.cross(source, destination);
    const sine = AutoMovieCoreVector3.length(cross);
    const cosine = AutoMovieCoreVector3.dot(source, destination);
    if (sine === 0 && cosine > 0) return goal;
    if (!(sine > 0 || cosine < 0)) return undefined;
    // A half turn has no unique normal. Keep the effector's authored up
    // direction, or its right direction when up lies on the turning ray.
    const normal = sine === 0
      ? pole(AutoMovieCoreQuaternion.multiply(rotation, point.rotation), source)
      : AutoMovieCoreVector3.normalize(cross);
    return turned(
      goal,
      goal.point,
      AutoMovieCoreQuaternion.prepareAxisAngle(normal)(
        Math.atan2(sine, cosine) * 180 / Math.PI,
      ),
    );
  };
}

function pole(
  rotation: IAutoMovieQuaternion,
  source: IAutoMovieVector3,
): IAutoMovieVector3 {
  const up = AutoMovieCoreQuaternion.rotateVector(rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  const orthogonal = AutoMovieCoreVector3.cross(
    source,
    AutoMovieCoreVector3.cross(up, source),
  );
  return AutoMovieCoreVector3.length(orthogonal) > 0
    ? AutoMovieCoreVector3.normalize(orthogonal)
    : AutoMovieCoreQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 });
}
