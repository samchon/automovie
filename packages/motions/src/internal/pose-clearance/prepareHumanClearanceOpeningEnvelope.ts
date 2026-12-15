import { AutoMovieCorePhysics, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanSignature } from "../../audit/AutoMovieMotionHumanSignature";
import type { AutoMovieMotionHumanClearance } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanClearance";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { IHumanColliderPlacementPlaced } from "../collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { prepareFitHumanPlants } from "../foot-support/prepareFitHumanPlants";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";

/** Bind collider shapes before sampling the crossing posture. */
export function prepareHumanClearanceOpeningEnvelope(
  body: IAutoMovieMotionHumanBody,
  frame: IAutoMovieMotionHumanFrame,
  toLocal: (point: IAutoMovieVector3) => IAutoMovieVector3,
  depth: { near: number; far: number; margin: number },
): (
  plan: Pick<IAutoMovieMotionHumanActionPlan, "end" | "posture">,
) => AutoMovieMotionHumanClearance.IOpeningEnvelope {
  const inverse: IAutoMovieQuaternion = humanFrameTurn(-frame.yaw);
  const near: number = depth.near - depth.margin;
  const far: number = depth.far + depth.margin;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const plant: ReturnType<typeof prepareFitHumanPlants> =
    prepareFitHumanPlants(body);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const colliders: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced<
    ((pose: IAutoMovieRigidTransform) => IAutoMoviePhysicalShapeBounds.IResult)[]
  >[] = prepareHumanColliderPlacementPlace(body.colliders.segments, (segment) =>
    segment.shapes.map((shape) =>
      AutoMovieCorePhysics.preparePhysicalShapeBounds(shape),
    ),
  );
  return (plan) => {
    const envelope: AutoMovieMotionHumanClearance.IOpeningEnvelope = {
      left: 0,
      right: 0,
      height: 0,
    };
    for (const t of [
      ...AutoMovieMotionHumanSignature.times(0, plan.end),
      plan.end,
    ]) {
      const current: IAutoMovieMotionHumanPosture = plan.posture(t);
      const fit: IAutoMoviePose = resolve(current).pose;
      const resolved: IAutoMoviePose = plant(
        body.projection(fit),
        current.limbs,
      ).pose;
      for (const segment of colliders(bones(resolved))) {
        const parent: IAutoMovieRigidTransform = {
          position: toLocal(segment.pose.position),
          rotation: AutoMovieCoreQuaternion.multiply(
            inverse,
            segment.pose.rotation,
          ),
        };
        for (const readBounds of segment.prepared) {
          const bounds: IAutoMoviePhysicalShapeBounds.IResult = readBounds(
            parent,
          );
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
