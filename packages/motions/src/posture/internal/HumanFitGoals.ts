import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanFitGoals, IAutoMovieMotionHumanJacobian, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { humanJacobianVelocity } from "./HumanJacobian";
import { humanFitGoalsBounds } from "./humanFitGoalsBounds";

/*
 * The actual unsigned angle, radians.
 * Parameter bones: The resolved bones.
 * Parameter target: The three landmarks and valid desired angle.
 * Returns: The included angle, radians.
 * If the target is invalid or either ray has zero length.
 */
export function humanFitGoalsAngle(
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  target: IAutoMovieMotionHumanFitGoals.IAngle,
): number {
  humanFitGoalsBounds(target);
  const [u, v]: [IAutoMovieVector3, IAutoMovieVector3] = rays(bones, target);
  return Math.atan2(
    AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(u, v)),
    AutoMovieEngineVector3.dot(u, v),
  );
}

/*
 * The included angle's analytic derivative per posture-variable unit.
 * Parameter bones: The same bones the motions were derived from.
 * Parameter motions: The existing geometric Jacobian's variable motions.
 * Parameter target: The three landmarks.
 * Returns: Radians per variable's unit, in motion order.
 * At collinear rays, where the unsigned angle has no unique
 * derivative.
 */
export function humanFitGoalsSlopes(
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  motions: readonly IAutoMovieMotionHumanJacobian.IMotion[],
  target: IAutoMovieMotionHumanFitGoals.IAngle,
): number[] {
  const [u, v]: [IAutoMovieVector3, IAutoMovieVector3] = rays(bones, target);
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(u, v);
  const length: number = AutoMovieEngineVector3.length(cross);
  if (length <= 0)
    throw new Error(
      "An included-angle fit needs a noncollinear starting configuration",
    );
  const n: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    cross,
    1 / length,
  );
  const gu: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.cross(u, n),
    1 / AutoMovieEngineVector3.dot(u, u),
  );
  const gv: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.cross(n, v),
    1 / AutoMovieEngineVector3.dot(v, v),
  );
  let atFirst: IAutoMovieVector3[] | undefined;
  let atVertex: IAutoMovieVector3[] | undefined;
  let atLast: IAutoMovieVector3[] | undefined;
  return motions.map(
    (motion: IAutoMovieMotionHumanJacobian.IMotion): number => {
      const a: IAutoMovieVector3 = velocity(
        bones,
        target.points[0],
        motion,
        (atFirst ??= []),
      );
      const b: IAutoMovieVector3 = velocity(
        bones,
        target.points[1],
        motion,
        (atVertex ??= []),
      );
      const c: IAutoMovieVector3 = velocity(
        bones,
        target.points[2],
        motion,
        (atLast ??= []),
      );
      return (
        AutoMovieEngineVector3.dot(
          gu,
          AutoMovieEngineVector3.subtract(a, b),
        ) +
        AutoMovieEngineVector3.dot(gv, AutoMovieEngineVector3.subtract(c, b))
      );
    },
  );
}

/*
 * Unit projection directions of a positional centre goal.
 * Parameter target: The positional goal.
 * Returns: Unit world directions, preserving their given order.
 * If an explicit direction is zero or non-finite.
 */
export function humanFitGoalsDirections(
  target: IAutoMovieMotionHumanFitGoals.ICentre,
): IAutoMovieVector3[] {
  return (target.axes ?? CENTRE_AXES).map(
    (axis: IAutoMovieMotionHumanFitGoals.IAxis): IAutoMovieVector3 => {
      switch (axis.type) {
        case "axis":
          if (axis.axis === "x") return { x: 1, y: 0, z: 0 };
          if (axis.axis === "y") return { x: 0, y: 1, z: 0 };
          if (axis.axis === "z") return { x: 0, y: 0, z: 1 };
          throw new Error("A centre goal names an unknown world axis");
        case "direction": {
          const length: number = AutoMovieEngineVector3.length(
            axis.direction,
          );
          if (length === 0)
            throw new Error(
              "A centre goal needs nonzero projection directions",
            );
          return AutoMovieEngineVector3.scale(axis.direction, 1 / length);
        }
        default:
          throw new Error("A centre goal needs a tagged projection axis");
      }
    },
  );
}

const CENTRE_AXES: readonly IAutoMovieMotionHumanFitGoals.IAxis[] = [
  { type: "axis", axis: "x" },
  { type: "axis", axis: "y" },
  { type: "axis", axis: "z" },
];

/*
 * World mean with the original ordered sums in one owned accumulator; no
 * borrowed bone or point vector is changed.
 */
function landmark(
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  points: IAutoMovieMotionHumanFitGoals.Landmark,
): IAutoMovieVector3 {
  if (points.length === 0)
    throw new Error("A landmark needs at least one point");
  const sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const point of points) {
    const bone: IAutoMovieResolvedBone | undefined = bones.get(point.bone);
    if (bone === undefined)
      throw new Error(`A landmark's bone ${point.bone} is absent`);
    const placed: IAutoMovieVector3 =
      point.point === undefined
        ? bone.worldPosition
        : AutoMovieEngineVector3.add(
            bone.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              bone.worldRotation,
              point.point,
            ),
          );
    sum.x = sum.x + placed.x;
    sum.y = sum.y + placed.y;
    sum.z = sum.z + placed.z;
  }
  return AutoMovieEngineVector3.scale(sum, 1 / points.length);
}

/*
 * Mean current rigid-point velocity, preparing each world point at its first
 * original read for later unchanged-bone motions.
 */
function velocity(
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  points: IAutoMovieMotionHumanFitGoals.Landmark,
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  positions: IAutoMovieVector3[],
): IAutoMovieVector3 {
  const sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let k: number = 0;
  for (const point of points) {
    const at: IAutoMovieVector3 =
      positions[k] ?? (positions[k] = landmark(bones, [point]));
    ++k;
    const speed: IAutoMovieVector3 = humanJacobianVelocity(
      motion,
      point.bone,
      at,
    );
    sum.x = sum.x + speed.x;
    sum.y = sum.y + speed.y;
    sum.z = sum.z + speed.z;
  }
  return AutoMovieEngineVector3.scale(sum, 1 / points.length);
}

/*
 * Endpoint-minus-vertex rays; a zero ray does not define an included angle.
 */
function rays(
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  target: IAutoMovieMotionHumanFitGoals.IAngle,
): [IAutoMovieVector3, IAutoMovieVector3] {
  const vertex: IAutoMovieVector3 = landmark(bones, target.points[1]);
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    landmark(bones, target.points[0]),
    vertex,
  );
  const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    landmark(bones, target.points[2]),
    vertex,
  );
  if (
    AutoMovieEngineVector3.length(u) <= 0 ||
    AutoMovieEngineVector3.length(v) <= 0
  )
    throw new Error("An included angle needs two nonzero rays");
  return [u, v];
}
