import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieMotionHumanColliders, IAutoMovieMotionHumanAuditTangleModel, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanAuditModelFrame } from "./IHumanAuditModelFrame";
import { HumanColliderPlacement } from "./HumanColliderPlacement";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";

/*
 * A body placed as the audit reads it.
 * Parameter body: The body.
 * Parameter bones: Its posed bones.
 * Parameter others: Another body's placed segments it is read against.
 * Parameter externals: Segments no human body carries it is read against, a
 * carrier's included.
 * Returns: The frame.
 */
export function humanAuditModelFrame(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  others: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
  externals: readonly IAutoMovieMotionHumanColliders.IExternal[] = [],
): IHumanAuditModelFrame {
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
    HumanColliderPlacement(body, bones);
  return {
    model,
    placed,
    probes: placed.map(
      (
        segment: IAutoMovieMotionHumanColliders.IPlaced,
        i: number,
      ): IAutoMovieVector3[] =>
        model.parts[i]!.probes.map(
          (probe: IAutoMovieVector3): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(
              segment.pose.position,
              AutoMovieEngineQuaternion.rotateVector(segment.pose.rotation, probe),
            ),
        ),
    ),
    others,
    externals,
  };
}
