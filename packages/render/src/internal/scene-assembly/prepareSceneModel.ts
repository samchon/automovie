import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieGeometry,
  IAutoMovieGeometryError,
  IAutoMovieJointAxes,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkinRollHelper,
  IAutoMovieWind,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderRollHelper } from "../../scene/animation/IAutoMovieRenderRollHelper";
import type { IAutoMovieRenderDetachedGpuBytes } from "../../scene/assembly/IAutoMovieRenderDetachedGpuBytes";
import type { IAutoMovieRenderShapeUpdate } from "../../scene/geometry/IAutoMovieRenderShapeUpdate";
import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderLeavesObject } from "../../scene/mesh/IAutoMovieRenderLeavesObject";
import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderModelMotion } from "../../scene/mesh/IAutoMovieRenderModelMotion";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import type { IAutoMovieRenderMorphUploadStats } from "../../scene/skeletal/IAutoMovieRenderMorphUploadStats";
import { bindCollisionAssembly } from "../collision-inspection/bindCollisionAssembly";
import { INSPECTION_IDENTITY_KEY } from "../inspection-identity/INSPECTION_IDENTITY_KEY";
import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import { createDefaultRenderMaterial } from "../material-textures/createDefaultRenderMaterial";
import type { IPreparedRenderContact } from "../skeletal-pose/IPreparedRenderContact";
import type { IRebindableApplyPose } from "../skeletal-pose/IRebindableApplyPose";
import type { ISkinPoseTemplate } from "../skeletal-pose/ISkinPoseTemplate";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { SKIN_POSE_TEMPLATE } from "../skeletal-pose/SKIN_POSE_TEMPLATE";
import { applyDualQuaternionSkinning } from "../skeletal-pose/applyDualQuaternionSkinning";
import { applyEightSlotSkinning } from "../skeletal-pose/applyEightSlotSkinning";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import { bindSparseMorphShadowHook } from "../skeletal-pose/bindSparseMorphShadowHook";
import { prepareRebindableApplyPose } from "../skeletal-pose/prepareRebindableApplyPose";
import { prepareRenderContact } from "../skeletal-pose/prepareRenderContact";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";
import type { IApplyMaterialWearResult } from "../surface-shaders/IApplyMaterialWearResult";
import { applyReliefWeightShading } from "../surface-shaders/applyReliefWeightShading";
import { applyWearShading } from "../surface-shaders/applyWearShading";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { IPartSkinBinding } from "./IPartSkinBinding";
import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";
import type { IPreparedShapeRig } from "./IPreparedShapeRig";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { attachMorphRegionMesh } from "./attachMorphRegionMesh";
import { bindPartSkins } from "./bindPartSkins";
import { bindSparseMorphTargets } from "./bindSparseMorphTargets";
import { buildGeometry } from "./buildGeometry";
import { buildSkeletonHelperBones } from "./buildSkeletonHelperBones";
import { buildSkinSkeleton } from "./buildSkinSkeleton";
import { carriesVisemeTargets } from "./carriesVisemeTargets";
import { readModelFacialChannels } from "./readModelFacialChannels";
import { freezeStaticSceneTransforms } from "./freezeStaticSceneTransforms";
import { listDrivenMorphTargets } from "./listDrivenMorphTargets";
import { measureDetachedGpuBytes } from "./measureDetachedGpuBytes";
import { measureMorphUploadStats } from "./measureMorphUploadStats";
import { mountModelLeaves } from "./mountModelLeaves";
import { normalizeGeometrySkinWeights } from "./normalizeGeometrySkinWeights";
import { placeUndrawnModelPart } from "./placeUndrawnModelPart";
import { prepareApplyShape } from "./prepareApplyShape";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";
import { readSparseMorphLayout } from "./readSparseMorphLayout";
import { splitMeshMorphRegions } from "./splitMeshMorphRegions";

/**
 * Prepare an immutable render model template whose geometries, bind buffers,
 * morph deltas and materials are constructed once and shared across any number
 * of independent posed instances (#3183).
 *
 * Each instance builds its own bones, skeletons and shadow materials. A part
 * skin binds to that instance's joint parts by {@link bindPartSkins}, as in
 * {@link buildSceneModel}.
 */
export function prepareSceneModel(
  model: IAutoMovieModel,
  resolveTexture?: AutoMovieRenderTextureResolver,
): IAutoMovieRenderPreparedModel {
  const sharedGeometries: THREE.BufferGeometry[] = [];
  const sharedMaterials: THREE.Material[] = [];

  const definitions: Map<string, IAutoMovieMaterial> = new Map(
    model.materials.map(
      (m: IAutoMovieMaterial): [string, IAutoMovieMaterial] => [m.id, m],
    ),
  );
  const materialCache: Map<string, THREE.MeshStandardMaterial> = new Map();

  const templates: (IPreparedPartTemplate | IUndrawnPartTemplate)[] = [];
  const geometryFindings: Map<string, readonly IAutoMovieGeometryError[]> = new Map();
  let morphBytes: number = 0;
  try {
    for (const part of model.parts) {
      const skin: IAutoMovieMeshSkin | null =
        part.attachedBone === null && part.geometry.type === "mesh"
          ? part.geometry.mesh.skin
          : null;
      const partSkin: IAutoMovieMeshPartSkin | undefined =
        part.attachedBone === null && part.geometry.type === "mesh"
          ? part.geometry.mesh.partSkin
          : undefined;
      const definition: IAutoMovieMaterial | undefined =
        part.material === null ? undefined : definitions.get(part.material);
      // A skin draws its morph targets on regional pieces, the first of which
      // is the part's own mesh, as buildSceneModel does. A worn material keeps
      // one geometry so feature edges do not trace split-piece borders.
      const pieces: IAutoMovieMesh[] =
        skin !== null &&
        part.geometry.type === "mesh" &&
        definition?.wear === undefined
          ? splitMeshMorphRegions(part.geometry.mesh)
          : [];
      const drawnGeometry: IAutoMovieGeometry =
        pieces.length > 1 ? { type: "mesh", mesh: pieces[0]! } : part.geometry;
      const built: ReturnType<typeof buildGeometry> =
        buildGeometry(drawnGeometry);
      const findings: readonly IAutoMovieGeometryError[] = [
        ...(built.success ? [] : built.errors),
        ...(built.warnings ?? []),
      ];
      if (findings.length !== 0) geometryFindings.set(part.id, findings);
      if (built.value === null) {
        templates.push({ part, geometry: null });
        continue;
      }
      let geo: THREE.BufferGeometry = built.value;
      const geoIndex: number = sharedGeometries.length;
      sharedGeometries.push(geo);
      if (skin !== null || partSkin !== undefined)
        normalizeGeometrySkinWeights(
          geo,
          drawnGeometry.type === "mesh"
            ? (drawnGeometry.mesh.skin ?? drawnGeometry.mesh.partSkin)?.weights
            : null,
        );
      const regions: IPreparedRegionTemplate[] = pieces
        .slice(1)
        .map((piece: IAutoMovieMesh): IPreparedRegionTemplate => {
          const geometry: THREE.BufferGeometry = buildGeometry({
            type: "mesh",
            mesh: piece,
          }).value!;
          sharedGeometries.push(geometry);
          normalizeGeometrySkinWeights(geometry, piece.skin?.weights);
          morphBytes += readSparseMorphLayout(geometry)?.bytes ?? 0;
          return { geometry, joints: { geometry }, driven: listDrivenMorphTargets(piece.targets) };
        });
      const colored: boolean = geo.hasAttribute("color");
      const weighted: boolean = geo.hasAttribute("reliefWeight");
      const dualQuaternion: boolean =
        (skin ?? partSkin)?.method === "dual-quaternion";
      const eightSlot: boolean = skin?.influences === 8;
      const sparseMorph: boolean =
        readSparseMorphLayout(geo) !== undefined ||
        regions.some(
          (region: IPreparedRegionTemplate): boolean =>
            readSparseMorphLayout(region.geometry) !== undefined,
        );
      let mat: THREE.MeshStandardMaterial;
      if (definition?.wear !== undefined) {
        // A worn material reads this geometry's own feature edges, so each
        // part gets its own material and its non-indexed geometry, matching
        // `buildSceneModel`.
        mat = buildRenderMaterial(definition, resolveTexture);
        sharedMaterials.push(mat);
        mat.vertexColors = colored;
        if (weighted && mat.normalMap !== null) applyReliefWeightShading(mat);
        if (eightSlot) applyEightSlotSkinning(mat, dualQuaternion);
        else if (dualQuaternion) applyDualQuaternionSkinning(mat);
        if (sparseMorph) applySparseMorphMaterial(mat);
        const sourceGeo: THREE.BufferGeometry = geo;
        const worn: IApplyMaterialWearResult = applyWearShading(
          sourceGeo,
          mat,
          definition.wear,
        );
        mat.addEventListener("dispose", (): void => worn.texture.dispose());
        geo = worn.geometry;
        sharedGeometries[geoIndex] = geo;
        sourceGeo.dispose();
        if (part.geometry.type === "mesh") {
          const rawIndices:
            | Uint16Array
            | Uint32Array
            | readonly number[]
            | null =
            readPreparedMeshBuffers(part.geometry.mesh)?.indices ??
            part.geometry.mesh.indices;
          if (rawIndices !== null)
            geo.userData.automovieSourceVertices = Int32Array.from(rawIndices);
        }
      } else {
        const cacheKey: string = `${part.material ?? "__default__"}|c=${colored ? 1 : 0}|w=${weighted ? 1 : 0}|dq=${dualQuaternion ? 1 : 0}|i8=${eightSlot ? 1 : 0}|sm=${sparseMorph ? 1 : 0}`;
        const cached: THREE.MeshStandardMaterial | undefined =
          materialCache.get(cacheKey);
        if (cached === undefined) {
          if (definition === undefined) {
            mat = createDefaultRenderMaterial();
            mat.vertexColors = colored;
            if (eightSlot) applyEightSlotSkinning(mat, dualQuaternion);
            else if (dualQuaternion) applyDualQuaternionSkinning(mat);
            if (sparseMorph) applySparseMorphMaterial(mat);
          } else {
            mat = buildRenderMaterial(definition, resolveTexture);
            mat.vertexColors = colored;
            if (weighted && mat.normalMap !== null)
              applyReliefWeightShading(mat);
            if (eightSlot) applyEightSlotSkinning(mat, dualQuaternion);
            else if (dualQuaternion) applyDualQuaternionSkinning(mat);
            if (sparseMorph) applySparseMorphMaterial(mat);
          }
          materialCache.set(cacheKey, mat);
          sharedMaterials.push(mat);
        } else mat = cached;
      }
      morphBytes += readSparseMorphLayout(geo)?.bytes ?? 0;
      templates.push({
        part,
        contact:
          skin !== null &&
          model.skeleton !== null &&
          part.geometry.type === "mesh" &&
          (part.geometry.mesh.contact !== undefined ||
            part.geometry.mesh.skin?.strain !== undefined ||
            part.geometry.mesh.skin?.correctives !== undefined)
            ? prepareRenderContact(part.geometry.mesh, model.skeleton, [
                geo,
                ...regions.map(
                  (region: IPreparedRegionTemplate): THREE.BufferGeometry =>
                    region.geometry,
                ),
              ])
            : undefined,
        geometry: geo,
        joints: skin !== null || partSkin !== undefined ? { geometry: geo } : undefined,
        material: mat,
        skin,
        partSkin,
        dualQuaternion,
        eightSlot,
        driven: listDrivenMorphTargets(
          drawnGeometry.type === "mesh"
            ? drawnGeometry.mesh.targets
            : undefined,
        ),
        regions,
      });
    }
  } catch (error: unknown) {
    for (const geo of sharedGeometries) geo.dispose();
    for (const mat of sharedMaterials) mat.dispose();
    throw error;
  }

  let disposed: boolean = false;
  const liveInstances: Set<IAutoMovieRenderModelInstance> = new Set();

  return {
    ...(geometryFindings.size === 0 ? {} : { geometryFindings }),
    get id(): string {
      return model.id;
    },
    get disposed(): boolean {
      return disposed;
    },
    get liveInstanceCount(): number {
      return liveInstances.size;
    },
    get morphBytes(): number {
      return morphBytes;
    },
    get morphUploadStats(): IAutoMovieRenderMorphUploadStats {
      return measureMorphUploadStats(sharedGeometries);
    },
    instantiate(
      jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
      restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    ): IAutoMovieRenderModelInstance {
      if (disposed)
        throw new Error(
          `IAutoMovieRenderPreparedModel "${model.id}" has been disposed`,
        );
      const ownedContactGeometries: THREE.BufferGeometry[] = [];
      const ownedMorphLayouts: ISparseMorphLayout[] = [];
      const ownedSkeletons: THREE.Skeleton[] = [];
      const ownedShadowMaterials: THREE.Material[] = [];

      const group: THREE.Group = new THREE.Group();
      group.name = model.name ?? model.id;
      if (group.name !== model.id)
        group.userData[INSPECTION_IDENTITY_KEY] = model.id;

      const bones: Map<AutoMovieHumanoidBone, THREE.Bone> = new Map();
      if (model.skeleton !== null) {
        for (const b of model.skeleton.bones) {
          const bone: THREE.Bone = new THREE.Bone();
          bone.name = b.bone;
          bone.position.set(
            b.rest.translation.x,
            b.rest.translation.y,
            b.rest.translation.z,
          );
          bone.quaternion.set(
            b.rest.rotation.x,
            b.rest.rotation.y,
            b.rest.rotation.z,
            b.rest.rotation.w,
          );
          bones.set(b.bone, bone);
        }
        for (const b of model.skeleton.bones) {
          const bone: THREE.Bone = bones.get(b.bone)!;
          const parent: THREE.Bone | undefined =
            b.parent !== null ? bones.get(b.parent) : undefined;
          (parent ?? group).add(bone);
        }
      }
      const skeletonHelpers: Map<AutoMovieSkinHelperBone, THREE.Bone> =
        buildSkeletonHelperBones(model.skeleton?.helpers ?? [], bones);

      const helperBones: Map<
        string,
        { bone: THREE.Bone; helper: IAutoMovieSkinRollHelper }
      > = new Map();
      const rollHelpers: IAutoMovieRenderRollHelper[] = [];
      for (const tpl of templates) {
        if (tpl.geometry === null || tpl.skin === null) continue;
        for (const helper of tpl.skin.rollHelpers ?? []) {
          if (helperBones.has(helper.name)) continue;
          const parentBone: THREE.Bone | undefined = bones.get(helper.parent);
          if (parentBone === undefined)
            throw new Error(
              `part "${tpl.part.id}" roll helper "${helper.name}" references missing parent bone "${helper.parent}"`,
            );
          const bone: THREE.Bone = new THREE.Bone();
          bone.name = helper.name;
          bone.position.set(
            helper.rest.translation.x,
            helper.rest.translation.y,
            helper.rest.translation.z,
          );
          bone.quaternion.set(
            helper.rest.rotation.x,
            helper.rest.rotation.y,
            helper.rest.rotation.z,
            helper.rest.rotation.w,
          );
          parentBone.add(bone);
          helperBones.set(helper.name, { bone, helper });
          rollHelpers.push({ bone, helper });
        }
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

      try {
        for (const tpl of templates) {
          if (tpl.geometry === null) {
            placeUndrawnModelPart(tpl.part, group, bones, parts, geometryFindings.get(tpl.part.id) ?? []);
            continue;
          }
          const deformation:
            | IAutoMovieMeshSkin
            | IAutoMovieMeshPartSkin
            | undefined = tpl.skin ?? tpl.partSkin;
          const mesh: THREE.Mesh | PosedSkinnedMesh =
            deformation !== undefined
              ? new PosedSkinnedMesh(
                  tpl.geometry,
                  tpl.material,
                  deformation.method ?? "linear",
                )
              : new THREE.Mesh(tpl.geometry, tpl.material);
          if (tpl.joints !== undefined)
            Object.assign(mesh, { [SKIN_POSE_TEMPLATE]: tpl.joints });
          bindSparseMorphTargets(mesh);
          if (
            (tpl.dualQuaternion || readSparseMorphMesh(mesh)) && tpl.skin === null
          ) {
            const depth: THREE.MeshDepthMaterial =
              new THREE.MeshDepthMaterial();
            const distance: THREE.MeshDistanceMaterial =
              new THREE.MeshDistanceMaterial();
            if (tpl.dualQuaternion) {
              applyDualQuaternionSkinning(depth);
              applyDualQuaternionSkinning(distance);
              mesh.userData.automovieDualQuaternionSkinning = true;
            }
            if (readSparseMorphMesh(mesh)) {
              applySparseMorphMaterial(depth);
              applySparseMorphMaterial(distance);
              bindSparseMorphShadowHook(mesh);
            }
            ownedShadowMaterials.push(depth, distance);
            mesh.customDepthMaterial = depth;
            mesh.customDistanceMaterial = distance;
          }
          mesh.visible = tpl.material.visible;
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
                  if (bone === undefined)
                    throw new Error(
                      `part "${tpl.part.id}" skin references missing bone "${joint}"`,
                    );
                  return bone;
                },
              );
              skeleton = buildSkinSkeleton(jointBones, tpl.dualQuaternion);
              skeletons.push({
                dualQuaternion: tpl.dualQuaternion,
                joints: tpl.skin.joints,
                skeleton,
              });
              ownedSkeletons.push(skeleton);
            }
            group.add(mesh);
            mesh.updateMatrixWorld(true);
            mesh.bind(skeleton, mesh.matrixWorld);
            const skinned: PosedSkinnedMesh[] = [
              mesh,
              ...tpl.regions.map(
                (region: IPreparedRegionTemplate): PosedSkinnedMesh =>
                  Object.assign(
                    attachMorphRegionMesh(mesh, region.geometry, region.driven),
                    { [SKIN_POSE_TEMPLATE]: region.joints },
                  ),
              ),
            ];
            const restUpdate: ReturnType<IPreparedRenderContact> | undefined =
              tpl.contact?.(skinned, ownedContactGeometries);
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
            for (const drawn of skinned) {
              const drawnSparse: boolean = readSparseMorphMesh(drawn);
              if (!tpl.dualQuaternion && !tpl.eightSlot && !drawnSparse)
                continue;
              const depth: THREE.MeshDepthMaterial =
                new THREE.MeshDepthMaterial();
              const distance: THREE.MeshDistanceMaterial =
                new THREE.MeshDistanceMaterial();
              if (tpl.eightSlot) {
                applyEightSlotSkinning(depth, tpl.dualQuaternion);
                applyEightSlotSkinning(distance, tpl.dualQuaternion);
              } else if (tpl.dualQuaternion) {
                applyDualQuaternionSkinning(depth);
                applyDualQuaternionSkinning(distance);
              }
              if (drawnSparse) {
                applySparseMorphMaterial(depth);
                applySparseMorphMaterial(distance);
                bindSparseMorphShadowHook(drawn);
              }
              ownedShadowMaterials.push(depth, distance);
              drawn.customDepthMaterial = depth;
              drawn.customDistanceMaterial = distance;
              if (tpl.dualQuaternion)
                drawn.userData.automovieDualQuaternionSkinning = true;
              if (tpl.eightSlot)
                drawn.userData.automovieEightSlotSkinning = true;
            }
          } else if (isAutoMovieSkinnedMesh(mesh) && tpl.partSkin !== undefined) {
            // Its joints are parts, bound once every part is built and placed.
            group.add(mesh);
            partSkins.push({ part: tpl.part.id, mesh, skin: tpl.partSkin });
          } else if (tpl.part.attachedBone !== null) {
            const parentBone: THREE.Bone | undefined = bones.get(
              tpl.part.attachedBone,
            );
            if (parentBone === undefined)
              throw new Error(
                `part "${tpl.part.id}" attachedBone references missing bone "${tpl.part.attachedBone}"`,
              );
            parentBone.add(mesh);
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
        bindPartSkins(
          group,
          parts,
          partSkins,
          (skeleton: THREE.Skeleton): THREE.Skeleton => {
            ownedSkeletons.push(skeleton);
            return skeleton;
          },
        );
      } catch (error: unknown) {
        for (const layout of ownedMorphLayouts) layout.dispose();
        for (const geo of ownedContactGeometries) geo.dispose();
        for (const mat of ownedShadowMaterials) mat.dispose();
        for (const skel of ownedSkeletons) skel.dispose();
        throw error;
      }

      if (model.skeleton === null) {
        bindCollisionAssembly(group, parts.values());
        if (partSkins.length === 0) freezeStaticSceneTransforms(group);
      }
      group.userData.automovieMorphBytes = morphBytes;

      const built: IAutoMovieRenderModelObject = {
        object: group,
        bones,
        parts,
        ...(skeletonHelpers.size === 0 ? {} : { helpers: skeletonHelpers }),
        ...(geometryFindings.size === 0 ? {} : { geometryFindings }),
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
      };

      const poseWriter: IRebindableApplyPose | null =
        model.skeleton === null
          ? null
          : prepareRebindableApplyPose(
              built,
              model.skeleton,
              jointAxes,
              restFrames,
              {
                ...(built.expressionJoints && { expressionJoints: built.expressionJoints }),
                ...(built.visemeJoints && { visemeJoints: built.visemeJoints }),
                ...(built.lookAt && { lookAt: built.lookAt }),
                ...(built.facialChannels && { facialChannels: built.facialChannels }),
                visemeTargets: built.visemeTargets === true,
              },
            );
      const shapeRig: IPreparedShapeRig | null =
        model.skeleton === null
          ? null
          : {
              skeleton: model.skeleton,
              bones,
              frames: skeletonHelpers,
              rollHelpers,
              skeletons: skeletons.map((entry): THREE.Skeleton => entry.skeleton),
              rebind: (
                patched: IAutoMovieSkeleton,
                nextRestFrames?: Readonly<
                  Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
                >,
              ): void => {
                poseWriter!.rebind(patched, nextRestFrames);
              },
            };
      let shapeRevision: number = 0;
      const shapeFn: (shape: IAutoMovieRenderShapeUpdate) => void =
        prepareApplyShape(
          group,
          shapeParts,
          ownedContactGeometries,
          ownedMorphLayouts,
          shapeRig,
          (): IAutoMovieRenderDetachedGpuBytes =>
            measureDetachedGpuBytes(shapeParts, ownedMorphLayouts),
          (): void => {
            ++shapeRevision;
          },
        );

      let instanceDisposed: boolean = false;
      const ownedLeaves: Set<IAutoMovieRenderLeavesObject> = new Set();
      const instance: IAutoMovieRenderModelInstance = {
        get model(): IAutoMovieRenderModelObject {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          return built;
        },
        get disposed(): boolean {
          return instanceDisposed;
        },
        get detachedGpuBytes(): IAutoMovieRenderDetachedGpuBytes {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          return measureDetachedGpuBytes(shapeParts, ownedMorphLayouts);
        },
        get shapeRevision(): number {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          return shapeRevision;
        },
        applyPose(
          pose: IAutoMoviePose,
          onContact?: Parameters<IAutoMovieRenderModelInstance["applyPose"]>[1],
        ): AutoMovieHumanoidBone[] {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          if (poseWriter === null)
            throw new Error(
              `model "${model.id}" has no skeleton to apply a pose to`,
            );
          return poseWriter.apply(pose, onContact);
        },
        applySample(sample: IAutoMovieMotionSample): void {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          if (poseWriter === null)
            throw new Error(
              `model "${model.id}" has no skeleton to apply a sample to`,
            );
          poseWriter.play(sample);
        },
        prepareMotion(
          motion: IAutoMovieRenderModelMotion,
        ): (sample: IAutoMovieMotionSample, second: number) => void {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          if (poseWriter === null)
            throw new Error(
              `model "${model.id}" has no skeleton to prepare a motion for`,
            );
          const replay: ReturnType<typeof poseWriter.prepare> =
            poseWriter.prepare(motion);
          const solved: number = shapeRevision;
          return (sample: IAutoMovieMotionSample, second: number): void => {
            if (instanceDisposed || shapeRevision !== solved)
              instance.applySample(sample);
            else replay(sample, second);
          };
        },
        applyShape(shape: IAutoMovieRenderShapeUpdate): void {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          shapeFn(shape);
        },
        leaves(wind: IAutoMovieWind): IAutoMovieRenderLeavesObject {
          if (instanceDisposed)
            throw new Error("IAutoMovieRenderModelInstance has been disposed");
          const mounted: IAutoMovieRenderLeavesObject = mountModelLeaves({
            model: model.id,
            stems: model.stems ?? {},
            parts,
            wind,
          });
          const handle: IAutoMovieRenderLeavesObject = {
            apply: mounted.apply,
            dispose: (): void => {
              ownedLeaves.delete(handle);
              mounted.dispose();
            },
          };
          ownedLeaves.add(handle);
          return handle;
        },
        dispose(): void {
          if (instanceDisposed) return;
          instanceDisposed = true;
          for (const leaves of [...ownedLeaves]) leaves.dispose();
          liveInstances.delete(instance);
          group.removeFromParent();
          for (const layout of ownedMorphLayouts) layout.dispose();
          for (const geo of ownedContactGeometries) geo.dispose();
          for (const mat of ownedShadowMaterials) mat.dispose();
          for (const skel of ownedSkeletons) skel.dispose();
        },
      };
      liveInstances.add(instance);
      return instance;
    },
    dispose(force: boolean = false): void {
      if (disposed) return;
      if (liveInstances.size > 0 && !force)
        throw new Error(
          `cannot dispose prepared model "${model.id}" while ${liveInstances.size} instance(s) remain live`,
        );
      for (const inst of [...liveInstances]) inst.dispose();
      disposed = true;
      for (const tpl of templates) {
        if (tpl.geometry === null || tpl.joints === undefined) continue;
        delete tpl.joints.skinSnapshot;
        for (const region of tpl.regions) delete region.joints.skinSnapshot;
      }
      for (const geo of sharedGeometries) geo.dispose();
      for (const mat of sharedMaterials) mat.dispose();
    },
  };
}

interface IPreparedPartTemplate {
  readonly joints: ISkinPoseTemplate | undefined;
  readonly contact: IPreparedRenderContact | undefined;
  readonly part: IAutoMovieModelPart;
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.MeshStandardMaterial;
  readonly skin: IAutoMovieMeshSkin | null;
  readonly partSkin: IAutoMovieMeshPartSkin | undefined;
  readonly dualQuaternion: boolean;
  readonly eightSlot: boolean;
  readonly driven: readonly Pick<
    IAutoMovieMeshMorphTarget,
    "name" | "driver"
  >[];
  readonly regions: readonly IPreparedRegionTemplate[];
}

interface IPreparedRegionTemplate {
  readonly joints: ISkinPoseTemplate;
  readonly geometry: THREE.BufferGeometry;
  readonly driven: readonly Pick<
    IAutoMovieMeshMorphTarget,
    "name" | "driver"
  >[];
}

/** An authored placement whose geometry preparation yielded no surface. */
interface IUndrawnPartTemplate {
  part: IAutoMovieModelPart;
  geometry: null;
}

/**
 * The scatter input of one drawn part: its source vertex count and indices.
 * A mesh source scatters from its authored arrays; any other source scatters
 * along the built geometry, without an index remap.
 */
function shapeSource(
  tpl: IPreparedPartTemplate,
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
