import type { IAutoMovieRigidTransform } from "@automovie/interface";
import * as THREE from "three";
import { AutoMovieRenderSkinnedMesh } from "../../scene/AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import type { IAutoMovieRenderModelObject } from "../../scene/IAutoMovieRenderModelObject";

/**
 * Apply solved world bone frames to an existing complete skin rig, retaining
 * unlisted bones' authored local transforms.
 */
export function createScenePhysicalPoseAdapter(
  model: IAutoMovieRenderModelObject,
): (poses: Readonly<Record<string, IAutoMovieRigidTransform>>) => void {
  const bones: Map<string, THREE.Object3D> = new Map(model.bones);
  const owned: Map<THREE.Object3D, string> = new Map(
    [...bones].map(
      ([name, object]: [string, THREE.Object3D<THREE.Object3DEventMap>]): [
        THREE.Object3D,
        string,
      ] => [object, name],
    ),
  );
  const ordered: ICreatePhysicalPoseAdapterOrderedItem[] = [];
  const skins: THREE.SkinnedMesh[] = [];
  const skeletons: Set<THREE.Skeleton> = new Set();
  model.object.traverse((object: THREE.Object3D): void => {
    if (owned.has(object)) ordered.push({ name: owned.get(object)!, object });
    if (AutoMovieRenderThreeKind.isSkinnedMesh(object)) {
      skins.push(object);
      skeletons.add(object.skeleton);
    }
  });
  const inverse: THREE.Matrix4 = new THREE.Matrix4();
  const position: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  const scale: THREE.Vector3 = new THREE.Vector3();
  return (poses: Readonly<Record<string, IAutoMovieRigidTransform>>): void => {
    for (const [bone, pose] of Object.entries(poses))
      if (
        !bones.has(bone) ||
        !pose ||
        Math.abs(
          Math.hypot(
            pose.rotation.x,
            pose.rotation.y,
            pose.rotation.z,
            pose.rotation.w,
          ) - 1,
        ) > 1e-5
      )
        throw new Error(`Invalid physical display bone frame: ${bone}`);
    model.object.updateWorldMatrix(true, true);
    for (const { name, object } of ordered)
      if (poses[name] !== undefined) {
        for (
          let ancestor: THREE.Object3D | null = object;
          ancestor;
          ancestor = ancestor.parent
        )
          if (
            Math.max(
              Math.abs(ancestor.scale.x - 1),
              Math.abs(ancestor.scale.y - 1),
              Math.abs(ancestor.scale.z - 1),
            ) > 1e-5
          )
            throw new Error(
              "Physical bone display requires metre-scale rig ancestors",
            );
        object.getWorldScale(scale);
        if (
          Math.max(
            Math.abs(scale.x - 1),
            Math.abs(scale.y - 1),
            Math.abs(scale.z - 1),
          ) > 1e-5
        )
          throw new Error(
            "Physical bone display requires metre-scale rig ancestors",
          );
      }
    for (const { name, object } of ordered) {
      const pose: IAutoMovieRigidTransform | undefined = poses[name];
      if (pose === undefined) continue;
      const parent: THREE.Object3D | null = object.parent;
      position.set(pose.position.x, pose.position.y, pose.position.z);
      if (parent) {
        parent.updateWorldMatrix(true, false);
        position.applyMatrix4(inverse.copy(parent.matrixWorld).invert());
        parent.getWorldQuaternion(rotation).invert();
      } else rotation.identity();
      object.position.copy(position);
      object.quaternion
        .set(pose.rotation.x, pose.rotation.y, pose.rotation.z, pose.rotation.w)
        .premultiply(rotation);
      object.updateMatrix();
      object.updateWorldMatrix(false, false);
    }
    model.object.updateWorldMatrix(true, true);
    for (const skeleton of skeletons) skeleton.update();
    for (const skin of skins) {
      if (AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(skin))
        skin.invalidatePose();
      else AutoMovieRenderSkinnedMesh.clearBounds(skin);
    }
  };
}

interface ICreatePhysicalPoseAdapterOrderedItem {
  name: string;
  object: THREE.Object3D;
}
