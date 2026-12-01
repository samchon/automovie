import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { humanJacobianVelocity } from "./humanJacobianVelocity";

/*
 * The mass centre's velocity under each posture variable.
 * Parameter body: The body and its mass model.
 * Parameter bones: The bones on which the motions were derived.
 * Parameter motions: The geometric Jacobian's variable motions.
 * Returns: World metres per variable unit, in motion order.
 */
export function humanFitBalanceVelocities(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  motions: readonly IAutoMovieMotionHumanJacobian.IMotion[],
): IAutoMovieVector3[] {
  const m: IAutoMovieResolveCenterOfMass.IModel = body.massModel;
  if (motions.length === 0) return [];

  // Laziness preserves the first variable's original prepare/velocity
  // order; later variables reuse only this unchanged reading's points.
  const points: (IAutoMovieVector3 | null | undefined)[] = new Array(
    m.segments.length,
  );
  return motions.map(
    (motion: IAutoMovieMotionHumanJacobian.IMotion): IAutoMovieVector3 => {
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      for (let i: number = 0; i < m.segments.length; ++i) {
        const s: IAutoMovieResolveCenterOfMass.IModel["segments"][number] =
          m.segments[i]!;
        let at: IAutoMovieVector3 | null | undefined = points[i];
        if (at === undefined) {
          const b: IAutoMovieResolvedBone | undefined = bones[AutoMovieEngineBoneIndex[s.bone]];
          if (b === undefined) {
            points[i] = null;
            continue;
          }
          at = AutoMovieEngineVector3.add(
            b.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(b.worldRotation, s.point),
          );
          points[i] = at;
        }
        if (at === null) continue;
        const velocity: IAutoMovieVector3 = humanJacobianVelocity(
          motion,
          s.bone,
          at,
        );
        x = x + velocity.x * s.mass;
        y = y + velocity.y * s.mass;
        z = z + velocity.z * s.mass;
      }
      const inverseMass: number = 1 / m.mass;
      return { x: x * inverseMass, y: y * inverseMass, z: z * inverseMass };
    },
  );
}
