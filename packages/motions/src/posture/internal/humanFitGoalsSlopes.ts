import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanFitGoals, IAutoMovieMotionHumanJacobian, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { humanJacobianVelocity } from "./humanJacobianVelocity";
import { humanFitGoalsRays } from "./humanFitGoalsRays";
import { humanFitGoalsLandmark } from "./humanFitGoalsLandmark";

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
  const [u, v]: [IAutoMovieVector3, IAutoMovieVector3] = humanFitGoalsRays(bones, target);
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
      positions[k] ?? (positions[k] = humanFitGoalsLandmark(bones, [point]));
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
