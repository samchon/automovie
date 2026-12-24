import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
  IAutoMovieSkinRollHelper,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderRollHelper } from "../../scene/animation/IAutoMovieRenderRollHelper";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { bindCollisionAssembly } from "../collision-inspection/bindCollisionAssembly";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { buildLight } from "../environment-lighting/buildLight";
import { INSPECTION_IDENTITY_KEY } from "../inspection-identity/INSPECTION_IDENTITY_KEY";
import { copyRenderMaterial } from "../material-textures/copyRenderMaterial";
import type { IPreparedRenderContact } from "../skeletal-pose/IPreparedRenderContact";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { SKIN_POSE_TEMPLATE } from "../skeletal-pose/SKIN_POSE_TEMPLATE";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import { bindSkinDeformations } from "../skeletal-pose/bindSkinDeformations";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { IModelPartTemplate } from "./IModelPartTemplate";
import type { IModelTemplate } from "./IModelTemplate";
import type { IMorphRegionTemplate } from "./IMorphRegionTemplate";
import type { IMountedModel } from "./IMountedModel";
import type { IOwnedResource } from "./IOwnedResource";
import type { IPartSkinBinding } from "./IPartSkinBinding";
import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";
import { attachMorphRegionMesh } from "./attachMorphRegionMesh";
import { bindPartSkins } from "./bindPartSkins";
import { bindSparseMorphTargets } from "./bindSparseMorphTargets";
import { buildSkeletonHelperBones } from "./buildSkeletonHelperBones";
import { buildSkinSkeleton } from "./buildSkinSkeleton";
import { carriesVisemeTargets } from "./carriesVisemeTargets";
import { createRigBone } from "./createRigBone";
import { placeUndrawnModelPart } from "./placeUndrawnModelPart";
import { readModelFacialChannels } from "./readModelFacialChannels";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";

/**
 * Make one copy of a model from what its copies share: its own bones, joint
 * matrices, morph weights and shadow materials, with a mesh for each part.
 *
 * A rigid part is parented to its `attachedBone` and rides that bone. A skin
 * is bound to the copy's skeleton, and a part skin to the copy's own joint
 * parts by {@link bindPartSkins} once every part is placed. A part that names a
 * bone or a joint part that the model does not carry stands on the root of the
 * model, and a fault on it says so (#1106). Parts with the same ordered joint slots share one skeleton and bone
 * texture. A dual quaternion blend casts shadows through its own depth and
 * distance materials, so the shadow deforms like the surface.
 *
 * @param own Takes each skeleton and shadow material as soon as it exists.
 * @param contacts Takes the geometries that a contact writes for this copy
 *   alone; without it the contact writes the shared ones.
 */
export function mountModelTemplate(
  model: IAutoMovieModel,
  template: IModelTemplate,
  own: <Resource extends IOwnedResource>(resource: Resource) => Resource,
  contacts?: THREE.BufferGeometry[],
): IMountedModel {
  const group: THREE.Group = new THREE.Group();
  group.name = model.name ?? model.id;
  if (group.name !== model.id)
    group.userData[INSPECTION_IDENTITY_KEY] = model.id;

  const bones: Map<AutoMovieHumanoidBone, THREE.Bone> = new Map();
  if (model.skeleton !== null) {
    for (const b of model.skeleton.bones)
      bones.set(b.bone, createRigBone(b.bone, b.rest));
    for (const b of model.skeleton.bones) {
      const bone: THREE.Bone = bones.get(b.bone)!;
      const parent: THREE.Bone | undefined =
        b.parent !== null ? bones.get(b.parent) : undefined;
      (parent ?? group).add(bone);
    }
  }
  const skeletonHelpers: Map<AutoMovieSkinHelperBone, THREE.Bone> =
    buildSkeletonHelperBones(model.skeleton?.helpers ?? [], bones, group);

  const helperBones: Map<
    string,
    { bone: THREE.Bone; helper: IAutoMovieSkinRollHelper }
  > = new Map();
  const rollHelpers: IAutoMovieRenderRollHelper[] = [];
  for (const tpl of template.parts) {
    if (tpl.geometry === null || tpl.skin === null) continue;
    for (const helper of tpl.skin.rollHelpers ?? []) {
      if (helperBones.has(helper.name)) continue;
      const parentBone: THREE.Bone | undefined = bones.get(helper.parent);
      const bone: THREE.Bone = createRigBone(helper.name, helper.rest);
      (parentBone ?? group).add(bone);
      helperBones.set(helper.name, { bone, helper });
      // Without its bone nothing turns it.
      if (parentBone !== undefined) rollHelpers.push({ bone, helper });
      else setDrawFault(bone, {
        code: "bone-missing",
        message: `The roll helper "${helper.name}" of the part "${tpl.part.id}" stands still on the root of the model, because the skeleton has no bone "${helper.parent}" to carry it.`,
      });
    }
  }

  const lights: IAutoMovieRenderModelObject.ILight[] = (model.lights ?? []).map(
    ({ link, light: stated }): IAutoMovieRenderModelObject.ILight => {
      const holder: THREE.Group = new THREE.Group();
      const light: THREE.Light = own(buildLight(stated));
      light.name = stated.id;
      const bone: THREE.Bone | undefined = bones.get(
        link as AutoMovieHumanoidBone,
      );
      if (link !== null && bone === undefined) setDrawFault(holder, {
        code: "light-unplaced",
        message: `The light "${stated.id}" stands in the frame of its model, because the link "${link}" that carries it is known by no rig yet.`,
      });
      (bone ?? group).add(holder.add(light));
      return { link, stated, holder, light };
    },
  );

  // What a channel moves belongs to one copy, and the others keep the shared material.
  const driven: ReadonlySet<string> = new Set(
    (model.outputs ?? []).flatMap(({ to }): readonly string[] =>
      to.type === "material" ? [to.material] : [],
    ),
  );
  const materials: Map<
    string,
    {
      readonly stated: IAutoMovieMaterial;
      readonly drawn: THREE.MeshStandardMaterial[];
    }
  > = new Map(
    model.materials
      .filter(({ id }): boolean => driven.has(id))
      .map((stated) => [stated.id, { stated, drawn: [] }]),
  );
  const copies: Map<THREE.Material, THREE.MeshStandardMaterial> = new Map();
  function materialOf({
    part,
    material,
  }: IModelPartTemplate): THREE.MeshStandardMaterial {
    const mine: THREE.MeshStandardMaterial[] | undefined =
      part.material === null ? undefined : materials.get(part.material)?.drawn;
    if (mine === undefined) return material;
    let copy: THREE.MeshStandardMaterial | undefined = copies.get(material);
    if (copy === undefined) {
      copy = own(copyRenderMaterial(material));
      copies.set(material, copy);
      mine.push(copy);
    }
    return copy;
  }

  group.updateMatrixWorld(true);
  const skeletons: {
    readonly dualQuaternion: boolean;
    readonly joints: readonly AutoMovieSkinJoint[];
    readonly skeleton: THREE.Skeleton;
  }[] = [];
  const parts: Map<string, THREE.Object3D> = new Map();
  const partSkins: IPartSkinBinding[] = [];
  const shapeParts: Map<string, IPreparedShapePart> = new Map();

  for (const tpl of template.parts) {
    if (tpl.geometry === null) {
      placeUndrawnModelPart(
        tpl.part,
        group,
        bones,
        parts,
        template.geometryFindings.get(tpl.part.id) ?? [],
      );
      continue;
    }
    const deformation:
      | IAutoMovieMeshSkin
      | IAutoMovieMeshPartSkin
      | undefined = tpl.skin ?? tpl.partSkin;
    const material: THREE.MeshStandardMaterial = materialOf(tpl);
    const mesh: THREE.Mesh | PosedSkinnedMesh =
      deformation !== undefined
        ? new PosedSkinnedMesh(
            tpl.geometry,
            material,
            deformation.method ?? "linear",
          )
        : new THREE.Mesh(tpl.geometry, material);
    if (tpl.joints !== undefined)
      Object.assign(mesh, { [SKIN_POSE_TEMPLATE]: tpl.joints });
    bindSparseMorphTargets(mesh);
    if (tpl.skin === null) bindSkinDeformations(mesh, tpl, own);
    // A material of this copy alone may come into sight, and says itself whether it is seen.
    mesh.visible = material.visible || material !== tpl.material;
    mesh.name = tpl.part.name ?? tpl.part.id;
    if (mesh.name !== tpl.part.id)
      mesh.userData[INSPECTION_IDENTITY_KEY] = tpl.part.id;
    parts.set(tpl.part.id, mesh);
    if (tpl.driven.length !== 0)
      mesh.userData.automovieMorphTargetDrivers = tpl.driven;
    if (tpl.part.transform !== null)
      applySceneObjectTransform(mesh, tpl.part.transform);

    if (isAutoMovieSkinnedMesh(mesh) && tpl.skin !== null) {
      let skeleton: THREE.Skeleton | undefined;
      for (let s: number = 0; s < skeletons.length; ++s) {
        const entry = skeletons[s]!;
        if (
          entry.dualQuaternion === tpl.dualQuaternion &&
          entry.joints.length === tpl.skin.joints.length &&
          entry.joints.every(
            (joint: AutoMovieSkinJoint, j: number): boolean =>
              joint === tpl.skin!.joints[j],
          )
        ) {
          skeleton = entry.skeleton;
          break;
        }
      }
      if (skeleton === undefined) {
        const jointBones: THREE.Bone[] = tpl.skin.joints.map(
          (joint: AutoMovieSkinJoint): THREE.Bone => {
            const bone: THREE.Bone | undefined =
              bones.get(joint as AutoMovieHumanoidBone) ??
              skeletonHelpers.get(joint as AutoMovieSkinHelperBone) ??
              helperBones.get(joint)?.bone;
            if (bone !== undefined) return bone;
            const still: THREE.Bone = new THREE.Bone();
            still.name = joint;
            group.add(still);
            still.updateMatrixWorld();
            setDrawFault(still, {
              code: "bone-missing",
              message: `What the part "${tpl.part.id}" hangs on the bone "${joint}" stays at rest, because the skeleton has no bone of that name.`,
            });
            return still;
          },
        );
        skeleton = own(buildSkinSkeleton(jointBones, tpl.dualQuaternion));
        skeletons.push({
          dualQuaternion: tpl.dualQuaternion,
          joints: tpl.skin.joints,
          skeleton,
        });
      }
      group.add(mesh);
      mesh.updateMatrixWorld(true);
      mesh.bind(skeleton, mesh.matrixWorld);
      const skinned: PosedSkinnedMesh[] = [
        mesh,
        ...tpl.regions.map(
          (region: IMorphRegionTemplate): PosedSkinnedMesh =>
            Object.assign(
              attachMorphRegionMesh(mesh, region.geometry, region.driven),
              { [SKIN_POSE_TEMPLATE]: region.joints },
            ),
        ),
      ];
      const restUpdate: ReturnType<IPreparedRenderContact> | undefined =
        tpl.contact?.(skinned, contacts);
      const shapePieces: IPreparedShapePiece[] = skinned.map(
        (
          piece: PosedSkinnedMesh,
          k: number,
        ): IPreparedShapePiece => ({
          mesh: piece,
          geometry:
            k === 0 ? tpl.geometry : tpl.regions[k - 1]!.geometry,
        }),
      );
      shapeParts.set(tpl.part.id, {
        pieces: shapePieces,
        ...shapeSource(tpl),
        contact: restUpdate,
      });
      for (const drawn of skinned) bindSkinDeformations(drawn, tpl, own);
    } else if (isAutoMovieSkinnedMesh(mesh) && tpl.partSkin !== undefined) {
      // Its joints are parts, bound once every part is built and placed.
      group.add(mesh);
      partSkins.push({ part: tpl.part.id, mesh, skin: tpl.partSkin });
    } else if (tpl.part.attachedBone !== null) {
      const parentBone: THREE.Bone | undefined = bones.get(
        tpl.part.attachedBone,
      );
      if (parentBone === undefined) setDrawFault(mesh, {
        code: "bone-missing",
        message: `The part "${tpl.part.id}" stands on the root of the model, because the skeleton has no bone "${tpl.part.attachedBone}" to carry it.`,
      });
      (parentBone ?? group).add(mesh);
    } else {
      group.add(mesh);
    }
    if (!isAutoMovieSkinnedMesh(mesh) || tpl.skin === null)
      shapeParts.set(tpl.part.id, {
        pieces: [{ mesh, geometry: tpl.geometry }],
        ...shapeSource(tpl),
        contact: undefined,
      });
  }
  bindPartSkins(group, parts, partSkins, own);

  // Without a skeleton every part is fixed to the root: one rigid assembly
  // for placed collision checks while its parts keep their built placement.
  if (model.skeleton === null) bindCollisionAssembly(group, parts.values());
  group.userData.automovieMorphBytes = template.morphBytes;

  return {
    built: {
      object: group,
      bones,
      parts,
      ...(model.outputs === undefined ? {} : { outputs: model.outputs }),
      ...(materials.size === 0 ? {} : { materials }),
      ...(lights.length === 0 ? {} : { lights }),
      ...(skeletonHelpers.size === 0 ? {} : { helpers: skeletonHelpers }),
      ...(template.geometryFindings.size === 0
        ? {}
        : { geometryFindings: template.geometryFindings }),
      ...(rollHelpers.length === 0 ? {} : { rollHelpers }),
      ...(model.lookAt === undefined ? {} : { lookAt: model.lookAt }),
      ...((model.expressionJoints?.length ?? 0) === 0
        ? {}
        : { expressionJoints: model.expressionJoints }),
      ...((model.visemeJoints?.length ?? 0) === 0
        ? {}
        : { visemeJoints: model.visemeJoints }),
      ...(carriesVisemeTargets(model) ? { visemeTargets: true } : {}),
      facialChannels: readModelFacialChannels(model),
    },
    bones,
    skeletonHelpers,
    rollHelpers,
    skeletons: skeletons.map((entry): THREE.Skeleton => entry.skeleton),
    shapeParts,
  };
}

/**
 * The scatter input of one drawn part: its source vertex count and indices.
 * A mesh source scatters from its authored arrays; any other source scatters
 * along the built geometry, without an index remap.
 */
function shapeSource(
  tpl: IModelPartTemplate,
): Pick<IPreparedShapePart, "vertices" | "indices" | "targetNames"> {
  const targetNames: Set<string> = new Set();
  if (tpl.part.geometry.type === "mesh") {
    const mesh: IAutoMovieMesh = tpl.part.geometry.mesh;
    for (const target of mesh.targets ?? []) targetNames.add(target.name);
    const buffers: IPreparedMeshBuffers | undefined =
      readPreparedMeshBuffers(mesh);
    const positions: Float32Array | readonly number[] =
      buffers?.positions ?? mesh.positions;
    const indices: Uint16Array | Uint32Array | readonly number[] | null =
      buffers?.indices !== undefined ? buffers.indices : mesh.indices;
    return {
      vertices: positions.length / 3,
      indices,
      targetNames,
    };
  }
  return {
    vertices: tpl.geometry.getAttribute("position").count,
    indices: tpl.geometry.index?.array ?? null,
    targetNames,
  };
}
