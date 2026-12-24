import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRigPoseOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { listLinkLocals } from "../scene-assembly/listLinkLocals";
import type { IContactPoser } from "./IContactPoser";
import type { IRebindableApplyPose } from "./IRebindableApplyPose";
import type { IRigOutputs } from "./IRigOutputs";
import { invalidateSkinnedPose } from "./invalidateSkinnedPose";
import { listContactPosers } from "./listContactPosers";
import { prepareRigOutputs } from "./prepareRigOutputs";

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Prepare a drawn model for poses of its rig.
 *
 * Every link stands where the rig puts it, and what the channels and joints weigh follows. The
 * object of the model carries the root link to the root of the pose, or stands at the origin
 * without one, and keeps its scale. A morph target that nothing of the rig moves keeps its weight.
 *
 * @param own Takes what is made here and has to be released with the model.
 */
export function prepareRebindableApplyPose(
  target: IAutoMovieRenderModelObject,
  rig: IAutoMovieSkinRig,
  own?: (resource: IOwnedResource) => void,
): IRebindableApplyPose {
  let poser: AutoMovieGeometryRigPoseOperations.IRigPoser =
    AutoMovieGeometryRigPoseOperations.prepareRigPoser(rig);
  let back: IAutoMovieRigidTransform = backOf(rig);
  const { object, bones } = target;
  const nodes: readonly (THREE.Object3D | undefined)[] = poser.rig.links.map(({ id }) => bones.get(id));
  const contacts: readonly IContactPoser[] = listContactPosers(object);
  const outputs: IRigOutputs = prepareRigOutputs(
    target,
    {
      rig: poser.rig,
      // Another shape brings other readings under the same names.
      valueOf: (coordinate) => {
        let by: typeof poser = poser;
        let value: ReturnType<typeof poser.valueOf> = by.valueOf(coordinate);
        return (posed): number => {
          if (by !== poser) {
            by = poser;
            value = by.valueOf(coordinate);
          }
          return value?.(posed) ?? 0;
        };
      },
    },
    own,
  );
  return {
    apply: (pose, onContact): ReturnType<IRebindableApplyPose["apply"]> => {
      const posed: AutoMovieGeometryRigPoseOperations.IPosedRig =
        poser.pose({ root: null, values: pose.values });
      put(object, pose.root ? AutoMovieGeometryRigidTransform.prepareCompose(pose.root)(back) : ORIGIN);
      for (const [link, local] of listLinkLocals(poser.rig, posed.frames).entries()) {
        const node: THREE.Object3D | undefined = nodes[link];
        if (node) put(node, local);
      }
      outputs.write(posed);
      if (contacts.length) {
        const placed: readonly IAutoMovieResolvedBone[] =
          AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, posed.frames);
        for (const contact of contacts) contact(placed, onContact);
      }
      // Culling, shadows and picking follow the new pose.
      invalidateSkinnedPose(object);
      return AutoMovieGeometryRigPoseOperations.checkRigPose(poser.rig, pose);
    },
    rebind: (next): void => {
      poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(next);
      back = backOf(next);
    },
  };
}

/** The frame of the model in that of the root link at rest. */
function backOf({ root }: IAutoMovieSkinRig): IAutoMovieRigidTransform {
  return AutoMovieGeometryRigidTransform.prepareRelative(root)(ORIGIN);
}

function put(node: THREE.Object3D, { position, rotation }: IAutoMovieRigidTransform): void {
  node.position.copy(position);
  node.quaternion.copy(rotation);
  if (!node.matrixAutoUpdate) node.updateMatrix();
}
