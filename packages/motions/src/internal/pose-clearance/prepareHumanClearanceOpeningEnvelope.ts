import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanSignature } from "../../audit/AutoMovieMotionHumanSignature";
import type { AutoMovieMotionHumanClearance } from "../../authoring/AutoMovieMotionHumanClearance";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { prepareFitHumanPlants } from "../../posture/internal/prepareFitHumanPlants";
import { prepareHumanColliderPlacementPlace } from "../../posture/internal/prepareHumanColliderPlacementPlace";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/** Bind collider shapes before sampling the crossing posture. */
export function prepareHumanClearanceOpeningEnvelope(
  body: IAutoMovieMotionHumanBody,
  frame: IAutoMovieMotionHumanFrame,
  toLocal: (point: IAutoMovieVector3) => IAutoMovieVector3,
  depth: { near: number; far: number; margin: number },
): (
  plan: Pick<IAutoMovieMotionHumanActionPlan, "end" | "posture">,
) => AutoMovieMotionHumanClearance.IOpeningEnvelope {
  const inverse = humanFrameTurn(-frame.yaw);
  const near = depth.near - depth.margin;
  const far = depth.far + depth.margin;
  const resolve = prepareResolveHumanPosture(body);
  const plant = prepareFitHumanPlants(body);
  const bones = preparePoseBones(body);
  const colliders = prepareHumanColliderPlacementPlace(
    body.colliders.segments,
    (segment) =>
      segment.shapes.map((shape) =>
        AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
      ),
  );
  return (plan) => {
    const envelope: AutoMovieMotionHumanClearance.IOpeningEnvelope = { left: 0, right: 0, height: 0 };
    for (const t of [
      ...AutoMovieMotionHumanSignature.times(0, plan.end),
      plan.end,
    ]) {
      const current = plan.posture(t);
      const fit = resolve(current).pose;
      const resolved = plant(body.projection(fit), current.limbs).pose;
      for (const segment of colliders(bones(resolved))) {
        const parent: IAutoMovieRigidTransform = {
          position: toLocal(segment.pose.position),
          rotation: AutoMovieEngineQuaternion.multiply(
            inverse,
            segment.pose.rotation,
          ),
        };
        for (const readBounds of segment.prepared) {
          const bounds = readBounds(parent);
          if (bounds.max.z < near || bounds.min.z > far) continue;
          envelope.left = Math.min(envelope.left, bounds.min.x);
          envelope.right = Math.max(envelope.right, bounds.max.x);
          envelope.height = Math.max(envelope.height, bounds.max.y);
        }
      }
    }
    return envelope;
  };
}
