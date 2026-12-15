import {
  AutoMovieCoreImplicitSkinning,
  AutoMovieCoreKinematics,
  AutoMovieCoreSkinning,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHelperPose,
  IAutoMovieImplicitRegion,
  IAutoMovieJointAxes,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { IPreparedMeshBuffers } from "../scene-assembly/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../scene-assembly/readPreparedMeshBuffers";
import { CONTACT_BINDING } from "./CONTACT_BINDING";
import type { IContactBinding } from "./IContactBinding";
import type { IContactMesh } from "./IContactMesh";
import type { IContactRestUpdate } from "./IContactRestUpdate";
import type { IContactShapePatch } from "./IContactShapePatch";
import type { IContactTargetTable } from "./IContactTargetTable";
import type { IPreparedRenderContact } from "./IPreparedRenderContact";
import type { ITransportedRegionIndexResult } from "./ITransportedRegionIndexResult";
import type { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { createContactGeometry } from "./createContactGeometry";
import { createTransportedRegionIndex } from "./createTransportedRegionIndex";
import { hasContactRegionOverlap } from "./hasContactRegionOverlap";
import { updateContactTargetTable } from "./updateContactTargetTable";

const EMPTY_INT32: Int32Array = new Int32Array(0);

/**
 * Bind one field projector to the original mesh and index each occurrence
 * of its vertices across the pieces, including duplicates at shared seams.
 */
export function prepareRenderContact(
  source: IAutoMovieMesh,
  skeleton: IAutoMovieSkeleton,
  geometries: readonly THREE.BufferGeometry[],
): IPreparedRenderContact {
  const rest: readonly IAutoMovieResolvedBone[] =
    AutoMovieCoreKinematics.prepareResolvePose(skeleton)({
      skeleton: skeleton.id,
      root: null,
      joints: [],
    });
  const buffers: IPreparedMeshBuffers | undefined =
    readPreparedMeshBuffers(source);
  const sourcePositions: Float32Array | readonly number[] =
    buffers?.positions ?? source.positions;
  const sourceNormals: Float32Array | readonly number[] | null =
    buffers?.normals !== undefined ? buffers.normals : source.normals;
  const sourceIndices: Uint16Array | Uint32Array | readonly number[] | null =
    buffers?.indices !== undefined ? buffers.indices : source.indices;
  const hasStrain: boolean = source.skin?.strain !== undefined;
  const contact: IAutoMovieMeshContact | undefined = source.contact;
  const vertexCount: number = sourcePositions.length / 3;

  // The projector subtracts the morph contribution before the shader adds
  // it back. Both operations must use the same RGBA16F normal deltas.
  const templateContactTargets:
    | readonly IAutoMovieMeshMorphTarget[]
    | undefined =
    hasStrain &&
    source.targets?.some(
      (target: IAutoMovieMeshMorphTarget): boolean => target.normals !== null,
    )
      ? source.targets.map(
          (target: IAutoMovieMeshMorphTarget): IAutoMovieMeshMorphTarget =>
            target.normals === null
              ? target
              : {
                  ...target,
                  normals: Float32Array.from(
                    target.normals,
                    (value: number): number =>
                      THREE.DataUtils.fromHalfFloat(
                        THREE.DataUtils.toHalfFloat(value),
                      ),
                  ),
                },
        )
      : source.targets;

  // Pass an explicit shallow typed-array view to core contact preparation so
  // decoded human skins never fire lazy `number[]` boxing getters (#5148).
  const contactSource: IAutoMovieMesh =
    buffers === undefined && templateContactTargets === source.targets
      ? source
      : ({
          positions: sourcePositions,
          normals: sourceNormals,
          uvs: null,
          indices: sourceIndices,
          skin: source.skin,
          ...(source.partSkin === undefined
            ? {}
            : { partSkin: source.partSkin }),
          ...(templateContactTargets === undefined
            ? {}
            : { targets: templateContactTargets }),
          ...(contact === undefined ? {} : { contact }),
          ...(source.physicalVertices === undefined
            ? {}
            : { physicalVertices: source.physicalVertices }),
        } as unknown as IAutoMovieMesh);

  // Share one immutable pair-independent region index across the template and
  // every reshaped instance so live drags reuse pre-sampled 32^3 HRBF grids
  // through closed-form bone-local transport without re-baking (#5154).
  const baseRegionIndex:
    | AutoMovieCoreImplicitSkinning.IRegionIndex
    | undefined =
    contact === undefined
      ? undefined
      : AutoMovieCoreImplicitSkinning.prepareRegionIndex({
          regions: contact.regions,
          restPositions: sourcePositions,
          vertexRegions: contact.vertexRegions,
          indices: sourceIndices,
          restNormals: sourceNormals,
        });

  const carrierIndices: Int32Array | undefined =
    contact === undefined
      ? undefined
      : Int32Array.from(
          contact.carriers.map((bone: AutoMovieHumanoidBone): number => {
            const index: number = rest.findIndex(
              (b: IAutoMovieResolvedBone): boolean => b.bone === bone,
            );
            if (index < 0)
              throw new Error(
                `Mesh contact's carrier ${bone} is not a rest bone.`,
              );
            return index;
          }),
        );

  const hasPartner: Uint8Array | undefined =
    contact === undefined
      ? undefined
      : ((): Uint8Array => {
          const flags: Uint8Array = new Uint8Array(contact.regions.length);
          for (const [a, b] of contact.pairs) {
            if (a >= 0 && a < flags.length) flags[a] = 1;
            if (b >= 0 && b < flags.length) flags[b] = 1;
          }
          return flags;
        })();

  let templateMembersByRegion: Int32Array[] | undefined;
  let templateLocalBounds: (Float64Array | null)[] | undefined;
  let templateRestVerticesSeparated: boolean | undefined;

  function ensureTemplateRegionMembers(): readonly Int32Array[] {
    if (templateMembersByRegion !== undefined) return templateMembersByRegion;
    const regionCount: number = contact!.regions.length;
    const vr: ArrayLike<number> = contact!.vertexRegions;
    const counts: Int32Array = new Int32Array(regionCount);
    for (let v: number = 0; v < vr.length; ++v) {
      const r: number = vr[v]!;
      if (r >= 0 && r < regionCount) counts[r] = counts[r]! + 1;
    }
    const members: Int32Array[] = Array.from(
      { length: regionCount },
      (_: unknown, r: number): Int32Array => new Int32Array(counts[r]!),
    );
    const cursors: Int32Array = new Int32Array(regionCount);
    for (let v: number = 0; v < vr.length; ++v) {
      const r: number = vr[v]!;
      if (r >= 0 && r < regionCount) {
        const at: number = cursors[r]!;
        members[r]![at] = v;
        cursors[r] = at + 1;
      }
    }
    templateMembersByRegion = members;
    return members;
  }

  function ensureTemplateRegionLocalBounds(): {
    readonly members: readonly Int32Array[];
    readonly localBounds: readonly (Float64Array | null)[];
  } {
    const members: readonly Int32Array[] = ensureTemplateRegionMembers();
    if (templateLocalBounds !== undefined)
      return {
        members,
        localBounds: templateLocalBounds,
      };
    const regionCount: number = contact!.regions.length;
    const localBounds: (Float64Array | null)[] = new Array<Float64Array | null>(
      regionCount,
    ).fill(null);
    const scratch: Float64Array = new Float64Array(3);
    for (let r: number = 0; r < regionCount; ++r) {
      const list: Int32Array = members[r]!;
      if (list.length === 0) continue;
      const bone: IAutoMovieResolvedBone = rest[carrierIndices![r]!]!;
      const q: IAutoMovieQuaternion = bone.worldRotation;
      const bpx: number = bone.worldPosition.x;
      const bpy: number = bone.worldPosition.y;
      const bpz: number = bone.worldPosition.z;
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      for (let i: number = 0; i < list.length; ++i) {
        const o: number = 3 * list[i]!;
        rotateConjQuat(
          q.x,
          q.y,
          q.z,
          q.w,
          sourcePositions[o]! - bpx,
          sourcePositions[o + 1]! - bpy,
          sourcePositions[o + 2]! - bpz,
          scratch,
        );
        const lx: number = scratch[0]!;
        const ly: number = scratch[1]!;
        const lz: number = scratch[2]!;
        if (lx < minX) minX = lx;
        if (lx > maxX) maxX = lx;
        if (ly < minY) minY = ly;
        if (ly > maxY) maxY = ly;
        if (lz < minZ) minZ = lz;
        if (lz > maxZ) maxZ = lz;
      }
      localBounds[r] = new Float64Array([minX, minY, minZ, maxX, maxY, maxZ]);
    }
    templateLocalBounds = localBounds;
    return { members, localBounds };
  }

  const factory: AutoMovieCoreImplicitSkinning.IMeshContact =
    AutoMovieCoreImplicitSkinning.prepareMeshContact(
      contactSource,
      rest,
      skeleton.helpers,
      undefined,
      baseRegionIndex === undefined ? undefined : { index: baseRegionIndex },
    );
  const targets: readonly IAutoMovieMeshMorphTarget[] = source.targets ?? [];
  const starts: number[] = [];
  let count: number = 0;
  for (const geometry of geometries) {
    starts.push(count);
    count += geometry.getAttribute("position").count;
  }
  const first: Int32Array = new Int32Array(vertexCount).fill(-1);
  const next: Int32Array = new Int32Array(count);
  const piece: Int32Array = new Int32Array(count);
  geometries.forEach((geometry: THREE.BufferGeometry, part: number): void => {
    const indices: Int32Array | undefined =
      geometry.userData.automovieSourceVertices;
    const size: number = geometry.getAttribute("position").count;
    for (let i: number = 0; i < size; ++i) {
      const v: number = indices?.[i] ?? i;
      const at: number = starts[part]! + i;
      next[at] = first[v]!;
      first[v] = at;
      piece[at] = part;
    }
  });
  return bind;

  function bind(
    meshes: readonly PosedSkinnedMesh[],
    owned?: THREE.BufferGeometry[],
  ): IContactRestUpdate {
    const read: ReturnType<
      typeof AutoMovieCoreSkinning.prepareMorphTargetWeights
    > = AutoMovieCoreSkinning.prepareMorphTargetWeights(targets);
    const slots: [number[], number[], number[]][] = [];
    // Each split piece owns a local list of influences. Expressions write
    // the same weight to every copy. Read one occurrence per source target.
    const expressions: [number[], number, number][] = [];
    const found: Set<number> = new Set();
    for (const mesh of meshes) {
      (mesh as IContactMesh)[CONTACT_BINDING] = null;
      const weights: number[] | undefined = mesh.morphTargetInfluences;
      if (weights === undefined) continue;
      const local: number[] = [];
      const full: number[] = [];
      const sources: readonly number[] | undefined =
        mesh.geometry.userData.automovieSourceTargets;
      for (let index: number = 0; index < weights.length; ++index) {
        const i: number = sources?.[index] ?? index;
        const target: IAutoMovieMeshMorphTarget = targets[i]!;
        if (target.driver === null || target.driver === undefined) {
          if (!found.has(i)) {
            expressions.push([weights, index, i]);
            found.add(i);
          }
          continue;
        }
        local.push(index);
        full.push(i);
      }
      if (local.length !== 0) slots.push([weights, local, full]);
    }
    let previous: Int32Array = EMPTY_INT32;
    let shaded: Int32Array | undefined;
    let normals: Float64Array | undefined =
      hasStrain && sourceNormals !== null
        ? new Float64Array(sourcePositions.length)
        : undefined;
    // Per-instance shape state stays detached from the shared template.
    // Rest buffers copy incoming caller arrays so scratch reuse cannot corrupt
    // contact restores or lazily rebuilt projectors (#5154).
    let restPositions: ArrayLike<number> = sourcePositions;
    let restNormals: ArrayLike<number> | null = sourceNormals;
    let ownedRestPositions: Float64Array | null = null;
    let ownedRestNormals: Float64Array | null = null;
    let ownedTargets: IContactTargetTable | null = null;
    let currentSkeleton: IAutoMovieSkeleton = skeleton;
    let currentRest: readonly IAutoMovieResolvedBone[] = rest;
    let currentRegions: readonly IAutoMovieImplicitRegion[] | undefined =
      contact?.regions;
    let currentRegionIndex:
      | AutoMovieCoreImplicitSkinning.IRegionIndex
      | undefined = baseRegionIndex;
    let positionsEdited: boolean = false;
    let dirtyRest: boolean = false;
    let dirtyRegionBounds: boolean = false;
    let dirtyProjector: boolean = false;
    let dirtyRestSeparation: boolean = false;
    let instanceRestVerticesSeparated: boolean = false;
    const overlapBoundsScratch: Float64Array | undefined =
      contact === undefined
        ? undefined
        : new Float64Array(6 * contact.regions.length);
    const dirty: Set<THREE.BufferAttribute> = new Set();
    (meshes[0]! as IContactMesh)[CONTACT_BINDING] = instantiate;

    function isRestSeparated(): boolean {
      const members: readonly Int32Array[] = ensureTemplateRegionMembers();
      if (!positionsEdited) {
        templateRestVerticesSeparated ??= areRestRegionsSeparated(
          contact!,
          members,
          sourcePositions,
          overlapBoundsScratch!,
        );
        return templateRestVerticesSeparated;
      }
      if (dirtyRestSeparation) {
        instanceRestVerticesSeparated = areRestRegionsSeparated(
          contact!,
          members,
          restPositions,
          overlapBoundsScratch!,
        );
        dirtyRestSeparation = false;
      }
      return instanceRestVerticesSeparated;
    }

    function clearPreviousCorrections(): void {
      if (previous.length === 0 && shaded === undefined) return;
      if (previous.length !== 0) {
        write(previous, "position", restPositions);
        previous = EMPTY_INT32;
      }
      if (shaded !== undefined && restNormals !== null) {
        write(shaded, "normal", restNormals);
        shaded = undefined;
      }
      for (const buffer of dirty) buffer.needsUpdate = true;
      dirty.clear();
    }

    function instantiate(
      axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    ): ReturnType<IContactBinding> {
      let activeProject: AutoMovieCoreImplicitSkinning.IProjectMeshContact =
        factory.instantiate(axes);
      return (
        pose: IAutoMoviePose,
        resolved: readonly IAutoMovieResolvedBone[],
        onContact?: Parameters<ReturnType<IContactBinding>>[2],
      ): void => {
        const driven: (number | undefined)[] = read(pose);
        for (const [influences, local, full] of slots)
          for (let i: number = 0; i < local.length; ++i)
            influences[local[i]!] = driven[full[i]!] ?? 0;

        const start: number = onContact === undefined ? 0 : performance.now();

        if (dirtyRest) {
          currentRest = AutoMovieCoreKinematics.prepareResolvePose(
            currentSkeleton,
          )({
            skeleton: currentSkeleton.id,
            root: null,
            joints: [],
          });
          dirtyRest = false;
        }

        // At effective rest (all resolved bone transforms identical to
        // `currentRest`, no strain, no driven or expression morph weight, and
        // no helper deformation), every skinned vertex sits at `restPositions`.
        // Apply `prepareImplicitRegions.separates` directly to the rest-vertex
        // AABBs (FCL `ae86ecde7880` `AABB::overlap` / JoltPhysics `7f019b736a52`
        // `AABox::Overlaps` with `2 * clearance` margin) so overlapping compact
        // HRBF support boxes skip skinning and projector rebuilds whenever every
        // paired skin is strictly separated by more than `2 * clearance` and no
        // field-only obstacle is paired.
        if (
          !hasStrain &&
          contact !== undefined &&
          sameResolvedBones(currentRest, resolved) &&
          !hasActiveHelperPose(pose.helpers) &&
          !hasActiveMorphWeights(driven, expressions) &&
          isRestSeparated()
        ) {
          clearPreviousCorrections();
          onContact?.(
            onContact === undefined ? 0 : performance.now() - start,
            0,
            0,
          );
          return;
        }

        if (
          dirtyRegionBounds &&
          contact !== undefined &&
          baseRegionIndex !== undefined
        ) {
          if (positionsEdited) {
            const { members, localBounds } = ensureTemplateRegionLocalBounds();
            const transported: ITransportedRegionIndexResult =
              createTransportedRegionIndex(
                contact,
                baseRegionIndex,
                rest,
                currentRest,
                carrierIndices!,
                members,
                localBounds,
                restPositions,
                sourceIndices,
                restNormals,
                true,
              );
            currentRegions = transported.regions;
            currentRegionIndex = transported.index;
          } else {
            currentRegions = contact.regions;
            currentRegionIndex = baseRegionIndex;
          }
          dirtyRegionBounds = false;
        }

        // For contact-only meshes, skip rebuilding `prepareMeshContact` and its
        // per-region skinners on non-overlapping drag frames (bit-identical to
        // `prepareImplicitRegions.place` returning false).
        if (
          dirtyProjector &&
          !hasStrain &&
          contact !== undefined &&
          !hasContactRegionOverlap(
            currentRegions!,
            carrierIndices!,
            currentRest,
            resolved,
            contact.pairs,
            hasPartner!,
            overlapBoundsScratch!,
          )
        ) {
          clearPreviousCorrections();
          onContact?.(
            onContact === undefined ? 0 : performance.now() - start,
            0,
            0,
          );
          return;
        }

        if (dirtyProjector) {
          const updatedTargets:
            | readonly IAutoMovieMeshMorphTarget[]
            | undefined =
            ownedTargets !== null ? ownedTargets.targets : templateContactTargets;
          const updatedContactSource: IAutoMovieMesh = {
            positions: restPositions,
            normals: restNormals,
            uvs: null,
            indices: sourceIndices,
            skin: source.skin,
            ...(source.partSkin === undefined
              ? {}
              : { partSkin: source.partSkin }),
            ...(updatedTargets === undefined
              ? {}
              : { targets: updatedTargets }),
            ...(contact === undefined
              ? {}
              : {
                  contact: {
                    ...contact,
                    regions: currentRegions!,
                  },
                }),
            ...(source.physicalVertices === undefined
              ? {}
              : { physicalVertices: source.physicalVertices }),
          } as unknown as IAutoMovieMesh;
          const nextFactory: AutoMovieCoreImplicitSkinning.IMeshContact =
            AutoMovieCoreImplicitSkinning.prepareMeshContact(
              updatedContactSource,
              currentRest,
              currentSkeleton.helpers,
              undefined,
              currentRegionIndex === undefined
                ? undefined
                : { index: currentRegionIndex },
            );
          activeProject = nextFactory.instantiate(axes);
          dirtyProjector = false;
        }

        // Strain acts on the driven skin. Contact and normal reconstruction
        // also need the authored shapes, when they visit this part.
        function resolvedWeights(): (number | undefined)[] {
          const complete: (number | undefined)[] = driven.slice();
          for (const [weights, local, sourceIndex] of expressions)
            complete[sourceIndex] = weights[local];
          return complete;
        }
        const {
          regions,
          vertices,
          positions,
          normalVertices,
        }: AutoMovieCoreImplicitSkinning.IDisplacement = activeProject(
          resolved,
          driven,
          pose.helpers,
          normals,
          expressions.length === 0 ? undefined : resolvedWeights,
        );
        if (previous.length !== 0 || vertices.length !== 0) {
          write(previous, "position", restPositions);
          if (shaded && restNormals !== null)
            write(shaded, "normal", restNormals);
          write(vertices, "position", restPositions, positions);
          if (normalVertices) write(normalVertices, "normal", normals!);
          shaded = normalVertices;
          previous = vertices;
          for (const buffer of dirty) buffer.needsUpdate = true;
          dirty.clear();
        }
        onContact?.(
          onContact === undefined ? 0 : performance.now() - start,
          regions,
          vertices.length,
        );
      };
    }

    return (patch: IContactShapePatch): void => {
      if (patch.positions !== undefined) {
        const positions: ArrayLike<number> = patch.positions;
        if (
          ownedRestPositions === null ||
          ownedRestPositions.length !== positions.length
        )
          ownedRestPositions = new Float64Array(positions.length);
        ownedRestPositions.set(positions);
        restPositions = ownedRestPositions;
        const normalsUpdate: ArrayLike<number> | null | undefined =
          patch.normals;
        if (normalsUpdate !== undefined && normalsUpdate !== null) {
          if (
            ownedRestNormals === null ||
            ownedRestNormals.length !== normalsUpdate.length
          )
            ownedRestNormals = new Float64Array(normalsUpdate.length);
          ownedRestNormals.set(normalsUpdate);
          restNormals = ownedRestNormals;
          if (hasStrain && normals === undefined)
            normals = new Float64Array(positions.length);
        }
        // `writeRestShapeGeometry` overwrote every vertex with the new rest
        // positions and normals, clearing any active contact offsets in place.
        previous = EMPTY_INT32;
        shaded = undefined;
        positionsEdited = true;
        dirtyRegionBounds = true;
        dirtyRestSeparation = true;
        dirtyProjector = true;
      }
      if (
        patch.morphDeltas !== undefined &&
        patch.morphDeltas.length !== 0 &&
        source.targets !== undefined
      ) {
        // Select support indices from the unquantized `source.targets` to match
        // `buildSparseMorphLayout` while quantizing stored strain normals to RGBA16F.
        ownedTargets = updateContactTargetTable(
          ownedTargets,
          source.targets,
          vertexCount,
          patch.morphDeltas,
          hasStrain,
        );
        dirtyProjector = true;
      }
      if (patch.skeleton !== undefined) {
        currentSkeleton = patch.skeleton;
        dirtyRest = true;
        dirtyRegionBounds = true;
        dirtyProjector = true;
      }
    };

    function write(
      vertices: Int32Array,
      name: "position" | "normal",
      values: ArrayLike<number>,
      delta?: Float64Array,
    ): void {
      for (let i: number = 0; i < vertices.length; ++i) {
        const v: number = vertices[i]!;
        for (let at: number = first[v]!; at !== -1; at = next[at]!) {
          const region: number = piece[at]!;
          const mesh: PosedSkinnedMesh = meshes[region]!;
          if (owned !== undefined && mesh.geometry === geometries[region]) {
            mesh.geometry = createContactGeometry(
              mesh.geometry,
              normals !== undefined,
            );
            owned.push(mesh.geometry);
          }
          const attribute: THREE.BufferAttribute =
            mesh.geometry.getAttribute(name) as THREE.BufferAttribute;
          const local: number = at - starts[region]!;
          attribute.setXYZ(
            local,
            values[3 * v]! + (delta?.[3 * i] ?? 0),
            values[3 * v + 1]! + (delta?.[3 * i + 1] ?? 0),
            values[3 * v + 2]! + (delta?.[3 * i + 2] ?? 0),
          );
          mark(attribute, local);
        }
      }
    }

    function mark(attribute: THREE.BufferAttribute, local: number): void {
      dirty.add(attribute);
      // Keep changes pending across poses when the piece has been culled.
      const range:
        | THREE.BufferAttribute["updateRanges"][number]
        | undefined = attribute.updateRanges[0];
      if (range === undefined) attribute.addUpdateRange(3 * local, 3);
      else {
        const end: number = Math.max(range.start + range.count, 3 * local + 3);
        range.start = Math.min(range.start, 3 * local);
        range.count = end - range.start;
      }
    }
  }
}

function sameResolvedBones(
  restBones: readonly IAutoMovieResolvedBone[],
  posedBones: readonly IAutoMovieResolvedBone[],
): boolean {
  if (restBones.length !== posedBones.length) return false;
  for (let i: number = 0; i < restBones.length; ++i) {
    const r: IAutoMovieResolvedBone = restBones[i]!;
    const p: IAutoMovieResolvedBone = posedBones[i]!;
    if (
      r.bone !== p.bone ||
      r.worldPosition.x !== p.worldPosition.x ||
      r.worldPosition.y !== p.worldPosition.y ||
      r.worldPosition.z !== p.worldPosition.z ||
      r.worldRotation.x !== p.worldRotation.x ||
      r.worldRotation.y !== p.worldRotation.y ||
      r.worldRotation.z !== p.worldRotation.z ||
      r.worldRotation.w !== p.worldRotation.w ||
      r.localRotation.x !== p.localRotation.x ||
      r.localRotation.y !== p.localRotation.y ||
      r.localRotation.z !== p.localRotation.z ||
      r.localRotation.w !== p.localRotation.w
    )
      return false;
  }
  return true;
}

function hasActiveHelperPose(
  helpers: readonly IAutoMovieHelperPose[] | undefined,
): boolean {
  if (helpers === undefined || helpers.length === 0) return false;
  for (let i: number = 0; i < helpers.length; ++i) {
    const h: IAutoMovieHelperPose = helpers[i]!;
    if (
      (h.flexion ?? 0) !== 0 ||
      (h.abduction ?? 0) !== 0 ||
      (h.twist ?? 0) !== 0
    )
      return true;
    const t: IAutoMovieVector3 | null | undefined = h.translation;
    if (t !== undefined && t !== null && (t.x !== 0 || t.y !== 0 || t.z !== 0))
      return true;
    const s: IAutoMovieVector3 | null | undefined = h.scale;
    if (s !== undefined && s !== null && (s.x !== 1 || s.y !== 1 || s.z !== 1))
      return true;
  }
  return false;
}

function hasActiveMorphWeights(
  driven: readonly (number | undefined)[],
  expressions: readonly (readonly [number[], number, number])[],
): boolean {
  for (let i: number = 0; i < driven.length; ++i)
    if ((driven[i] ?? 0) !== 0) return true;
  for (let i: number = 0; i < expressions.length; ++i) {
    const [weights, local]: readonly [number[], number, number] =
      expressions[i]!;
    if ((weights[local] ?? 0) !== 0) return true;
  }
  return false;
}

/**
 * Whether every contact pair's skinned member vertices are strictly separated
 * by more than `2 * contact.clearance` on at least one world axis at rest.
 *
 * Matches `prepareImplicitRegions.separates(a, b) || separates(b, a)` at
 * identity bone rotations (FCL `ae86ecde7880` `AABB::overlap` / `kDOP-inl.h`,
 * JoltPhysics `7f019b736a52` `AABox::Overlaps`): any paired field-only
 * obstacle (zero member vertices) or gap `<= 2 * clearance` returns `false`.
 */
function areRestRegionsSeparated(
  contact: IAutoMovieMeshContact,
  members: readonly Int32Array[],
  positions: ArrayLike<number>,
  bounds: Float64Array,
): boolean {
  const pairs: readonly (readonly [number, number])[] = contact.pairs;
  if (pairs.length === 0) return true;
  const regionCount: number = contact.regions.length;
  const needed: Uint8Array = new Uint8Array(regionCount);
  for (let i: number = 0; i < pairs.length; ++i) {
    const pair: readonly [number, number] = pairs[i]!;
    const a: number = pair[0];
    const b: number = pair[1];
    if (
      a < 0 ||
      a >= regionCount ||
      b < 0 ||
      b >= regionCount ||
      members[a]!.length === 0 ||
      members[b]!.length === 0
    )
      return false;
    needed[a] = 1;
    needed[b] = 1;
  }
  for (let r: number = 0; r < regionCount; ++r) {
    if (needed[r] === 0) continue;
    const list: Int32Array = members[r]!;
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = 0; i < list.length; ++i) {
      const o: number = 3 * list[i]!;
      const x: number = positions[o]!;
      const y: number = positions[o + 1]!;
      const z: number = positions[o + 2]!;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const o: number = 6 * r;
    bounds[o] = minX;
    bounds[o + 1] = minY;
    bounds[o + 2] = minZ;
    bounds[o + 3] = maxX;
    bounds[o + 4] = maxY;
    bounds[o + 5] = maxZ;
  }
  const gap: number = 2 * contact.clearance;
  for (let i: number = 0; i < pairs.length; ++i) {
    const pair: readonly [number, number] = pairs[i]!;
    const ao: number = 6 * pair[0];
    const bo: number = 6 * pair[1];
    let separated: boolean = false;
    for (let k: number = 0; k < 3; ++k) {
      const aMin: number = bounds[ao + k]!;
      const aMax: number = bounds[ao + 3 + k]!;
      const bMin: number = bounds[bo + k]!;
      const bMax: number = bounds[bo + 3 + k]!;
      if (
        bMax < aMin - gap ||
        bMin > aMax + gap ||
        aMax < bMin - gap ||
        aMin > bMax + gap
      ) {
        separated = true;
        break;
      }
    }
    if (!separated) return false;
  }
  return true;
}

function rotateConjQuat(
  qx: number,
  qy: number,
  qz: number,
  qw: number,
  px: number,
  py: number,
  pz: number,
  out: Float64Array,
): void {
  const tx: number = 2 * (-qy * pz + qz * py);
  const ty: number = 2 * (-qz * px + qx * pz);
  const tz: number = 2 * (-qx * py + qy * px);
  out[0] = px + qw * tx + (-qy * tz + qz * ty);
  out[1] = py + qw * ty + (-qz * tx + qx * tz);
  out[2] = pz + qw * tz + (-qx * ty + qy * tx);
}
