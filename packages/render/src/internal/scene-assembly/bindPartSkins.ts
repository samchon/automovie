import type { IAutoMovieTransform } from "@automovie/interface";
import * as THREE from "three";

import { setDrawFault } from "../draw-faults/setDrawFault";
import { DualQuaternionSkeleton } from "../skeletal-pose/DualQuaternionSkeleton";
import type { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import type { IPartSkinBinding } from "./IPartSkinBinding";

/**
 * Bind each part-skinned mesh of a built model to its joint parts.
 *
 * Every part must already be built and placed under `group`. A joint part
 * carries one stand-in `THREE.Bone`, named by its part id, at identity under
 * the part's object, so the bone's world is the part's however a writer moves
 * the part. A skin's inverse binds are its stored `binds` in the build's frame,
 * `inverse(groupWorld · B_j)`, and the mesh binds at its built placement, so
 * the GPU draws `Σ w·P_j(t)·B_j⁻¹` of the rest vertex whatever pose the model
 * was built at. Meshes with the same joints, binds and blend share one skeleton and
 * bone texture. Each bound mesh is flagged (`readPartSkin`), and the group's
 * world matrices are current on return.
 *
 * A joint that names no built part stands in the group where the skin was bound,
 * so its vertices stay at rest, and the mesh names it as a fault.
 *
 * @param group The model's group.
 * @param parts The built parts by id.
 * @param skins The part-skinned meshes, in part order.
 * @param own Registers each new skeleton with the builder's owner.
 */
export function bindPartSkins(
  group: THREE.Object3D,
  parts: ReadonlyMap<string, THREE.Object3D>,
  skins: readonly IPartSkinBinding[],
  own: (skeleton: THREE.Skeleton) => THREE.Skeleton,
): void {
  if (skins.length === 0) return;
  group.updateMatrixWorld(true);
  const proxies: Map<string, PartSkinBone> = new Map();
  const skeletons: {
    readonly joints: readonly string[];
    readonly binds: readonly IAutoMovieTransform[];
    readonly method: PosedSkinnedMesh["method"];
    readonly skeleton: THREE.Skeleton;
  }[] = [];
  for (const { part, mesh, skin } of skins) {
    for (const joint of new Set(skin.joints)) if (!parts.has(joint)) setDrawFault(mesh, {
      code: "bone-missing",
      about: joint,
      message: `What the part "${part}" hangs on its joint "${joint}" stays at rest, because the model has no part of that name.`,
    });
    let skeleton: THREE.Skeleton | undefined;
    for (let s: number = 0; s < skeletons.length; ++s) {
      const entry = skeletons[s]!;
      if (
        entry.method === mesh.method &&
        samePartSkinKey(entry.joints, entry.binds, skin.joints, skin.binds)
      ) {
        skeleton = entry.skeleton;
        break;
      }
    }
    if (skeleton === undefined) {
      const bones: THREE.Bone[] = skin.joints.map(
        (joint: string, j: number): THREE.Bone => {
          let bone: PartSkinBone | undefined = proxies.get(joint);
          if (bone !== undefined) return bone;
          const carrier: THREE.Object3D | undefined = parts.get(joint);
          bone = new PartSkinBone();
          bone.name = joint;
          if (carrier === undefined)
            applySceneObjectTransform(bone, skin.binds[j]!);
          (carrier ?? group).add(bone);
          // At identity under its part, whose world matrix is current.
          bone.updateMatrixWorld();
          // Each skin has its own bind of a part that is not there.
          if (carrier !== undefined) proxies.set(joint, bone);
          return bone;
        },
      );
      const inverses: THREE.Matrix4[] = skin.binds.map(
        (bind: IAutoMovieTransform): THREE.Matrix4 =>
          new THREE.Matrix4()
            .compose(
              new THREE.Vector3(
                bind.translation.x,
                bind.translation.y,
                bind.translation.z,
              ),
              new THREE.Quaternion(
                bind.rotation.x,
                bind.rotation.y,
                bind.rotation.z,
                bind.rotation.w,
              ),
              new THREE.Vector3(bind.scale.x, bind.scale.y, bind.scale.z),
            )
            .premultiply(group.matrixWorld)
            .invert(),
      );
      skeleton = own(
        mesh.method === "dual-quaternion"
          ? new DualQuaternionSkeleton(bones, inverses)
          : new THREE.Skeleton(bones, inverses),
      );
      skeletons.push({
        joints: skin.joints,
        binds: skin.binds,
        method: mesh.method,
        skeleton,
      });
    }
    mesh.bind(skeleton, mesh.matrixWorld);
    mesh.userData.automoviePartSkin = true;
    for (const bone of skeleton.bones)
      if (bone instanceof PartSkinBone) bone.dependents.add(mesh);
  }
}

/** A joint part can update after a skin that already checked its palette. */
class PartSkinBone extends THREE.Bone {
  public readonly dependents: Set<PosedSkinnedMesh> = new Set();
  private readonly lastWorld: THREE.Matrix4 = new THREE.Matrix4();

  public override updateMatrixWorld(force?: boolean): void {
    super.updateMatrixWorld(force);
    this.notifyIfMoved();
  }

  public override updateWorldMatrix(
    updateParents: boolean,
    updateChildren: boolean,
    force?: boolean,
  ): void {
    super.updateWorldMatrix(updateParents, updateChildren, force);
    this.notifyIfMoved();
  }

  private notifyIfMoved(): void {
    if (this.lastWorld.equals(this.matrixWorld)) return;
    this.lastWorld.copy(this.matrixWorld);
    for (const mesh of this.dependents) mesh.invalidatePose();
  }
}

function samePartSkinKey(
  jointsA: readonly string[],
  bindsA: readonly IAutoMovieTransform[],
  jointsB: readonly string[],
  bindsB: readonly IAutoMovieTransform[],
): boolean {
  if (jointsA.length !== jointsB.length || bindsA.length !== bindsB.length)
    return false;
  for (let i: number = 0; i < jointsA.length; ++i)
    if (jointsA[i] !== jointsB[i]) return false;
  for (let i: number = 0; i < bindsA.length; ++i) {
    const a: IAutoMovieTransform = bindsA[i]!;
    const b: IAutoMovieTransform = bindsB[i]!;
    if (
      a.translation.x !== b.translation.x ||
      a.translation.y !== b.translation.y ||
      a.translation.z !== b.translation.z ||
      a.rotation.x !== b.rotation.x ||
      a.rotation.y !== b.rotation.y ||
      a.rotation.z !== b.rotation.z ||
      a.rotation.w !== b.rotation.w ||
      a.scale.x !== b.scale.x ||
      a.scale.y !== b.scale.y ||
      a.scale.z !== b.scale.z
    )
      return false;
  }
  return true;
}
