import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieGeometry,
  IAutoMovieGeometryError,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
  IAutoMovieSkinRollHelper,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderRollHelper } from "../../scene/animation/IAutoMovieRenderRollHelper";
import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { bindCollisionAssembly } from "../collision-inspection/bindCollisionAssembly";
import { INSPECTION_IDENTITY_KEY } from "../inspection-identity/INSPECTION_IDENTITY_KEY";
import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import { createDefaultRenderMaterial } from "../material-textures/createDefaultRenderMaterial";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { applyDualQuaternionSkinning } from "../skeletal-pose/applyDualQuaternionSkinning";
import { applyEightSlotSkinning } from "../skeletal-pose/applyEightSlotSkinning";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import { bindSparseMorphShadowHook } from "../skeletal-pose/bindSparseMorphShadowHook";
import { prepareRenderContact } from "../skeletal-pose/prepareRenderContact";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";
import type { IApplyMaterialWearResult } from "../surface-shaders/IApplyMaterialWearResult";
import { applyReliefWeightShading } from "../surface-shaders/applyReliefWeightShading";
import { applyWearShading } from "../surface-shaders/applyWearShading";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { IOwnedResource } from "./IOwnedResource";
import type { IPartSkinBinding } from "./IPartSkinBinding";
import { attachMorphRegionMesh } from "./attachMorphRegionMesh";
import { bindPartSkins } from "./bindPartSkins";
import { bindSparseMorphTargets } from "./bindSparseMorphTargets";
import { buildGeometry } from "./buildGeometry";
import { buildSkeletonHelperBones } from "./buildSkeletonHelperBones";
import { buildSkinSkeleton } from "./buildSkinSkeleton";
import { carriesVisemeTargets } from "./carriesVisemeTargets";
import { readModelFacialChannels } from "./readModelFacialChannels";
import { constructOwnedSceneResources } from "./constructOwnedSceneResources";
import { listDrivenMorphTargets } from "./listDrivenMorphTargets";
import { placeUndrawnModelPart } from "./placeUndrawnModelPart";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";
import { readSparseMorphLayout } from "./readSparseMorphLayout";
import { splitMeshMorphRegions } from "./splitMeshMorphRegions";

/**
 * Build a renderable `three.js` object from an {@link IAutoMovieModel}.
 *
 * Constructs the bone hierarchy, then attaches each part. A rigid part is
 * parented to its `attachedBone` and rides that bone. A mesh with skin data
 * and no rigid attachment becomes a `THREE.SkinnedMesh` bound to the
 * skeleton. A mesh with a part skin and no rigid attachment becomes one bound
 * to its model's own joint parts by {@link bindPartSkins} once every part is
 * placed, so it deforms however a writer moves those parts. If a skin or part
 * skin comes with an `attachedBone`, the bone wins: the part is treated as a
 * rigid prop and its skin payload is ignored by the viewer. An `attachedBone`
 * the skeleton does not carry throws, the same class as a skin referencing a
 * missing bone (#1106): a silently root-parented prop renders frozen at the
 * origin while everything else looks right. A part skin naming a missing joint
 * part throws too.
 *
 * A skin or part skin whose `method` is `"dual-quaternion"` takes a material
 * variant with the dual quaternion vertex patch, and its mesh casts shadows
 * through its own patched depth and distance materials, so the shadow deforms
 * like the surface; the mesh is flagged so guide passes patch the materials
 * they swap in. Every skinned or part-skinned part is an
 * {@link PosedSkinnedMesh} of its skin's method, so bounds, culling, raycasts
 * and vertex queries read the blend the shader draws. Parts with the same
 * ordered joint slots share one skeleton and bone texture within this model,
 * and part skins with the same joints and binds share another; each mesh
 * retains its own bind matrix and blend method. Separate model builds own
 * independent skeletons and pose state.
 *
 * A mesh's morph targets reach `morphTargetDictionary` by name, so
 * {@link applyExpression} drives them, and its driven targets are recorded on
 * the mesh for {@link applyPose}. A skinned part without a worn material draws
 * its targets on the pieces of {@link splitMeshMorphRegions}: the part's mesh
 * holds the first and each other piece is an unnamed child of it, bound the
 * same way by {@link attachMorphRegionMesh}, so `three.js` packs one morph
 * texture per region rather than one as large as the body.
 *
 * The returned `bones` map is what {@link applyPose} drives, and the model's
 * `lookAt` rides along so {@link AutoMovieRenderPlayer} can turn its eye
 * bones.
 *
 * `resolveTexture` is how a declared PBR finish gets its pixels, and it is
 * the host's to supply because this package performs no I/O: the caller
 * decodes the model's bindings first (an `AutoMovieRenderTextureCache` primes
 * them in one pass) and hands over an {@link AutoMovieRenderTextureResolver}
 * that answers synchronously. Omitting it builds every material with its
 * scalar coefficients and no maps, which is exactly what a model declaring no
 * texture renders and what every pre-texture production still renders. The
 * resolver must answer with a texture object PER BINDING, because
 * {@link AutoMovieRenderMaterial.build} writes that binding's color space, UV
 * transform and sampler onto whatever it is given, and two slots sharing one
 * object would fight over one repeat. Every returned geometry and material is
 * registered as soon as it is acquired, before a later part, binding or
 * attachment can fail. Failure independently retires those owned objects,
 * including objects not yet attached to the group; successful return
 * transfers them to the caller. Texture wrappers stay with the resolver's
 * owner. A nested producer retires its own failed allocation. An anisotropic
 * rigid mesh without morph targets or normal maps receives native computed
 * tangents when its indexed normal/UV geometry supports them. Mapped and
 * deforming meshes retain their derivative frame: a rest tangent cannot
 * follow a morph or replace a transformed normal-map frame. This changes no
 * source arrays or material coefficients, is not a MikkTSpace bake guarantee
 * and leaves degenerate UVs on their existing fallback. Fully transparent,
 * non-transmissive parts stay hidden when a guide swaps materials. A part
 * whose material declares `wear` gets its own material instance and is drawn
 * non-indexed with its bind-pose feature edges, by
 * `AutoMovieRenderWearShading.apply`; disposing that material also disposes
 * its edge texture.
 */
export function buildSceneModel(
  model: IAutoMovieModel,
  resolveTexture?: AutoMovieRenderTextureResolver,
): IAutoMovieRenderModelObject {
  return constructOwnedSceneResources(
    (
      own: <Resource extends IOwnedResource>(resource: Resource) => Resource,
    ): IAutoMovieRenderModelObject => {
      const group: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
      group.name = model.name ?? model.id;
      // The display name hides the stable id from the inspection path, so the
      // id rides along for patterns that address the model by identity.
      if (group.name !== model.id)
        group.userData[INSPECTION_IDENTITY_KEY] = model.id;

      const bones: Map<
        AutoMovieHumanoidBone,
        THREE.Bone<THREE.Object3DEventMap>
      > = new Map<AutoMovieHumanoidBone, THREE.Bone>();
      if (model.skeleton !== null) {
        for (const b of model.skeleton.bones) {
          const bone: THREE.Bone<THREE.Object3DEventMap> = new THREE.Bone();
          bone.name = b.bone;
          // Rig rest SCALE is ignored, the engine's pinned convention (#1052):
          // `resolvePose` composes rotation and translation only, and
          // `motionToClip` matches it ("rest scale ignored on both sides").
          // Applying it here would render every descendant at the accumulated
          // scale product while ground contact, collision, and framing measured
          // the unscaled body. Scale stays first-class on scene NODES and object
          // motions (#1049). This convention is about rig bones only.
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
          const bone: THREE.Bone<THREE.Object3DEventMap> = bones.get(b.bone)!;
          const parent: THREE.Bone<THREE.Object3DEventMap> | undefined =
            b.parent !== null ? bones.get(b.parent) : undefined;
          (parent ?? group).add(bone);
        }
      }
      const skeletonHelpers: Map<AutoMovieSkinHelperBone, THREE.Bone> =
        buildSkeletonHelperBones(model.skeleton?.helpers ?? [], bones);

      const helperBones: Map<
        string,
        {
          bone: THREE.Bone<THREE.Object3DEventMap>;
          helper: IAutoMovieSkinRollHelper;
        }
      > = new Map();
      const rollHelpers: IAutoMovieRenderRollHelper[] = [];
      for (const part of model.parts) {
        if (
          part.attachedBone !== null ||
          part.geometry.type !== "mesh" ||
          part.geometry.mesh.skin === null
        )
          continue;
        for (const helper of part.geometry.mesh.skin.rollHelpers ?? []) {
          if (helperBones.has(helper.name)) continue;
          const parentBone: THREE.Bone<THREE.Object3DEventMap> | undefined =
            bones.get(helper.parent);
          if (parentBone === undefined)
            throw new Error(
              `part "${part.id}" roll helper "${helper.name}" references missing parent bone "${helper.parent}"`,
            );
          const bone: THREE.Bone<THREE.Object3DEventMap> = new THREE.Bone();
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

      // Inverse binds depend on bone rest worlds, which no part changes.
      // Establish them once before adding any skin instead of revisiting the
      // growing part graph for every mesh.
      group.updateMatrixWorld(true);
      const skeletons: {
        readonly dualQuaternion: boolean;
        readonly joints: readonly AutoMovieSkinJoint[];
        readonly skeleton: THREE.Skeleton;
      }[] = [];

      const definitions: Map<string, IAutoMovieMaterial> = new Map(
        model.materials.map(
          (m: IAutoMovieMaterial): [string, IAutoMovieMaterial] => [m.id, m],
        ),
      );
      const materials: Map<
        string,
        Map<string, THREE.MeshStandardMaterial>
      > = new Map<string, Map<string, THREE.MeshStandardMaterial>>();
      const parts: Map<
        string,
        THREE.Object3D<THREE.Object3DEventMap>
      > = new Map<string, THREE.Object3D>();
      const partSkins: IPartSkinBinding[] = [];
      const geometryFindings: Map<string, readonly IAutoMovieGeometryError[]> = new Map();
      let morphBytes: number = 0;
      for (const part of model.parts) {
        const skin: IAutoMovieMeshSkin | null =
          part.attachedBone === null && part.geometry.type === "mesh"
            ? part.geometry.mesh.skin
            : null;
        const partSkin: IAutoMovieMeshPartSkin | undefined =
          part.attachedBone === null && part.geometry.type === "mesh"
            ? part.geometry.mesh.partSkin
            : undefined;
        const deformation:
          | IAutoMovieMeshSkin
          | IAutoMovieMeshPartSkin
          | undefined = skin ?? partSkin;
        const dualQuaternion: boolean =
          deformation?.method === "dual-quaternion";
        const definition: IAutoMovieMaterial | undefined =
          part.material === null ? undefined : definitions.get(part.material);
        // A skin draws its morph targets on regional pieces, the first of
        // which is the part's own mesh. A worn material keeps one geometry,
        // whose feature edges would otherwise trace the piece borders.
        const pieces: IAutoMovieMesh[] =
          skin !== null &&
          part.geometry.type === "mesh" &&
          definition?.wear === undefined
            ? splitMeshMorphRegions(part.geometry.mesh)
            : [];
        const drawnGeometry: IAutoMovieGeometry =
          pieces.length > 1
            ? { type: "mesh", mesh: pieces[0]! }
            : part.geometry;
        const built: ReturnType<typeof buildGeometry> =
          buildGeometry(drawnGeometry);
        const findings: readonly IAutoMovieGeometryError[] = [
          ...(built.success ? [] : built.errors),
          ...(built.warnings ?? []),
        ];
        if (findings.length !== 0) geometryFindings.set(part.id, findings);
        if (built.value === null) {
          placeUndrawnModelPart(part, group, bones, parts, findings);
          continue;
        }
        let geo: THREE.BufferGeometry<
          THREE.NormalBufferAttributes,
          THREE.BufferGeometryEventMap
        > = own(built.value);
        const colored: boolean = geo.hasAttribute("color");
        // a mesh with relief weights takes its own variant, whose normal map's
        // slopes they scale; one without keeps the material as authored
        const weighted: boolean = geo.hasAttribute("reliefWeight");
        const eightSlot: boolean = skin?.influences === 8;
        const sparseMorph: boolean =
          readSparseMorphLayout(geo) !== undefined ||
          pieces
            .slice(1)
            .some(
              (piece: IAutoMovieMesh): boolean =>
                (piece.targets?.length ?? 0) > 0,
            );
        let mat: THREE.MeshStandardMaterial;
        if (definition === undefined) {
          mat = own(createDefaultRenderMaterial());
          mat.vertexColors = colored;
          if (eightSlot) applyEightSlotSkinning(mat, dualQuaternion);
          else if (dualQuaternion) applyDualQuaternionSkinning(mat);
          if (sparseMorph) applySparseMorphMaterial(mat);
        } else if (definition.wear !== undefined) {
          // A worn material reads this geometry's own feature edges, so each
          // part gets its own material and its non-indexed geometry.
          mat = own(buildRenderMaterial(definition, resolveTexture));
          mat.vertexColors = colored;
          if (weighted && mat.normalMap !== null) applyReliefWeightShading(mat);
          if (eightSlot) applyEightSlotSkinning(mat, dualQuaternion);
          else if (dualQuaternion) applyDualQuaternionSkinning(mat);
          if (sparseMorph) applySparseMorphMaterial(mat);
          const sourceGeo: THREE.BufferGeometry<
            THREE.NormalBufferAttributes,
            THREE.BufferGeometryEventMap
          > = geo;
          const worn: IApplyMaterialWearResult = applyWearShading(
            sourceGeo,
            mat,
            definition.wear,
          );
          geo = own(worn.geometry);
          own(worn.texture);
          // Release the replaced intermediate indexed geometry and its pre-wear
          // sparse morph textures immediately now that `worn.geometry` owns its
          // expanded layout.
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

          // Only the material's compiled program reads the edge texture, so
          // whoever disposes the part's material releases it too.
          mat.addEventListener("dispose", (): void => worn.texture.dispose());
        } else {
          let variants: Map<string, THREE.MeshStandardMaterial> | undefined =
            materials.get(definition.id);
          if (variants === undefined) {
            variants = new Map();
            materials.set(definition.id, variants);
          }
          const key: string = `${colored}:${weighted}:${dualQuaternion}:${eightSlot}:${sparseMorph}`;
          const cached: THREE.MeshStandardMaterial | undefined =
            variants.get(key);
          if (cached === undefined) {
            mat = own(buildRenderMaterial(definition, resolveTexture));
            mat.vertexColors = colored;
            if (weighted && mat.normalMap !== null)
              applyReliefWeightShading(mat);
            if (eightSlot) applyEightSlotSkinning(mat, dualQuaternion);
            else if (dualQuaternion) applyDualQuaternionSkinning(mat);
            if (sparseMorph) applySparseMorphMaterial(mat);
            variants.set(key, mat);
          } else mat = cached;
        }
        morphBytes += readSparseMorphLayout(geo)?.bytes ?? 0;
        // A supplied tangent also changes normal-map projection. Keep mapped
        // and deforming meshes on their prior derivative frame, rather than
        // replacing transformed UVs or a moving morph with UV0 rest tangents.
        const morphed: boolean =
          part.geometry.type === "mesh" &&
          (part.geometry.mesh.targets?.length ?? 0) > 0;
        if (
          (definition?.anisotropy?.strength ?? 0) > 0 &&
          deformation === undefined &&
          !morphed &&
          mat.normalMap === null &&
          geo.index !== null &&
          geo.hasAttribute("normal") &&
          geo.hasAttribute("uv")
        ) {
          geo.computeTangents();
          const tangent:
            | THREE.BufferAttribute
            | THREE.InterleavedBufferAttribute = geo.getAttribute("tangent");
          for (let k: number = 0; k < tangent.count; ++k) {
            const length: number = Math.hypot(
              tangent.getX(k),
              tangent.getY(k),
              tangent.getZ(k),
            );
            if (length === 0) {
              geo.deleteAttribute("tangent");
              break;
            }
          }
        }
        const mesh: THREE.Mesh<
          THREE.BufferGeometry<
            THREE.NormalBufferAttributes,
            THREE.BufferGeometryEventMap
          >,
          THREE.MeshStandardMaterial,
          THREE.Object3DEventMap
        > = deformation !== undefined
          ? new PosedSkinnedMesh(geo, mat, deformation.method ?? "linear")
          : new THREE.Mesh(geo, mat);
        bindSparseMorphTargets(mesh);
        if ((dualQuaternion || readSparseMorphMesh(mesh)) && skin === null) {
          // The depth and distance passes would otherwise draw this skin
          // linearly blended or without sparse morphs. Three copies the beauty
          // material's alpha, side and clipping onto a custom shadow material
          // before each draw, so each mesh keeps its own pair.
          const depth: THREE.MeshDepthMaterial = own(
            new THREE.MeshDepthMaterial(),
          );
          const distance: THREE.MeshDistanceMaterial = own(
            new THREE.MeshDistanceMaterial(),
          );
          if (dualQuaternion) {
            applyDualQuaternionSkinning(depth);
            applyDualQuaternionSkinning(distance);
            mesh.userData.automovieDualQuaternionSkinning = true;
          }
          if (readSparseMorphMesh(mesh)) {
            applySparseMorphMaterial(depth);
            applySparseMorphMaterial(distance);
            bindSparseMorphShadowHook(mesh);
          }
          mesh.customDepthMaterial = depth;
          mesh.customDistanceMaterial = distance;
        }
        mesh.visible = mat.visible;
        mesh.name = part.name ?? part.id;
        if (mesh.name !== part.id)
          mesh.userData[INSPECTION_IDENTITY_KEY] = part.id;
        parts.set(part.id, mesh);
        // Three's Mesh constructor ran updateMorphTargets(), so the dictionary
        // already names each target; applyPose writes the driven ones.
        const driven: Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[] =
          listDrivenMorphTargets(
            drawnGeometry.type === "mesh"
              ? drawnGeometry.mesh.targets
              : undefined,
          );
        if (driven.length !== 0)
          mesh.userData.automovieMorphTargetDrivers = driven;
        if (part.transform !== null)
          applySceneObjectTransform(mesh, part.transform);

        if (isAutoMovieSkinnedMesh(mesh) && skin !== null) {
          let skeleton: THREE.Skeleton | undefined;
          for (let s: number = 0; s < skeletons.length; ++s) {
            const entry = skeletons[s]!;
            if (
              entry.dualQuaternion === dualQuaternion &&
              entry.joints.length === skin.joints.length &&
              entry.joints.every(
                (joint: AutoMovieSkinJoint, j: number): boolean =>
                  joint === skin.joints[j],
              )
            ) {
              skeleton = entry.skeleton;
              break;
            }
          }
          if (skeleton === undefined) {
            const jointBones: THREE.Bone<THREE.Object3DEventMap>[] =
              skin.joints.map(
                (
                  joint: AutoMovieSkinJoint,
                ): THREE.Bone<THREE.Object3DEventMap> => {
                  const bone: THREE.Bone<THREE.Object3DEventMap> | undefined =
                    bones.get(joint as AutoMovieHumanoidBone) ??
                    skeletonHelpers.get(joint as AutoMovieSkinHelperBone) ??
                    helperBones.get(joint)?.bone;
                  if (bone === undefined)
                    throw new Error(
                      `part "${part.id}" skin references missing bone "${joint}"`,
                    );
                  return bone;
                },
              );
            skeleton = own(buildSkinSkeleton(jointBones, dualQuaternion));
            skeletons.push({ dualQuaternion, joints: skin.joints, skeleton });
          }
          group.add(mesh);

          // A palette's inverse binds are shared, but a mesh's authored TRS
          // determines its own bind matrix. Passing it explicitly also avoids
          // Three recalculating the shared inverses for each mesh.
          mesh.updateMatrixWorld(true);
          mesh.bind(skeleton, mesh.matrixWorld);
          const skinned: PosedSkinnedMesh[] = [
            mesh,
            ...pieces
              .slice(1)
              .map(
                (piece: IAutoMovieMesh): PosedSkinnedMesh => {
                  const pieceGeometry: THREE.BufferGeometry = own(
                    buildGeometry({ type: "mesh", mesh: piece }).value!,
                  );
                  morphBytes += readSparseMorphLayout(pieceGeometry)?.bytes ?? 0;
                  return attachMorphRegionMesh(
                    mesh,
                    pieceGeometry,
                    listDrivenMorphTargets(piece.targets),
                  );
                },
              ),
          ];
          if (
            part.geometry.type === "mesh" &&
            (part.geometry.mesh.contact !== undefined ||
              part.geometry.mesh.skin?.strain !== undefined ||
              part.geometry.mesh.skin?.correctives !== undefined) &&
            model.skeleton !== null
          )
            prepareRenderContact(
              part.geometry.mesh,
              model.skeleton,
              skinned.map(
                (piece: PosedSkinnedMesh): THREE.BufferGeometry =>
                  piece.geometry,
              ),
            )(skinned);
          for (const drawn of skinned) {
            drawn.normalizeSkinWeights();
            const drawnSparse: boolean = readSparseMorphMesh(drawn);
            if (!dualQuaternion && !eightSlot && !drawnSparse) continue;
            // The depth and distance passes would otherwise draw this skin
            // with stock 4-slot linear blending or without sparse morphs. Three
            // copies the beauty material's alpha, side and clipping onto a
            // custom shadow material before each draw, so each mesh keeps its
            // own pair.
            const depth: THREE.MeshDepthMaterial = own(
              new THREE.MeshDepthMaterial(),
            );
            const distance: THREE.MeshDistanceMaterial = own(
              new THREE.MeshDistanceMaterial(),
            );
            if (eightSlot) {
              applyEightSlotSkinning(depth, dualQuaternion);
              applyEightSlotSkinning(distance, dualQuaternion);
              drawn.userData.automovieEightSlotSkinning = true;
            } else if (dualQuaternion) {
              applyDualQuaternionSkinning(depth);
              applyDualQuaternionSkinning(distance);
            }
            if (drawnSparse) {
              applySparseMorphMaterial(depth);
              applySparseMorphMaterial(distance);
              bindSparseMorphShadowHook(drawn);
            }
            drawn.customDepthMaterial = depth;
            drawn.customDistanceMaterial = distance;
            // guide passes that swap the material read this to patch theirs
            if (dualQuaternion)
              drawn.userData.automovieDualQuaternionSkinning = true;
          }
        } else if (isAutoMovieSkinnedMesh(mesh) && partSkin !== undefined) {
          // Its joints are parts, bound once every part is built and placed.
          group.add(mesh);
          mesh.normalizeSkinWeights();
          partSkins.push({ part: part.id, mesh, skin: partSkin });
        } else if (part.attachedBone !== null) {
          // An unknown attachedBone must throw like the skin path above (#1106):
          // the silent fallback parented a hand-held prop to the model root,
          // rendering it frozen at the origin while everything else looked right,
          // the silent-skip class #1051 removed from the viewer.
          const parentBone: THREE.Bone<THREE.Object3DEventMap> | undefined =
            bones.get(part.attachedBone);
          if (parentBone === undefined)
            throw new Error(
              `part "${part.id}" attachedBone references missing bone "${part.attachedBone}"`,
            );
          parentBone.add(mesh);
        } else {
          group.add(mesh);
        }
      }

      bindPartSkins(group, parts, partSkins, own);

      // Without a skeleton every part is fixed to the root: one rigid assembly
      // for placed collision checks while its parts keep their built placement.
      if (model.skeleton === null) bindCollisionAssembly(group, parts.values());
      group.userData.automovieMorphBytes = morphBytes;

      return {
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
    },
  );
}
