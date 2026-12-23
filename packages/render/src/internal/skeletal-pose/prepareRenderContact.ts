import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import { statelessModel } from "../compiler-services/statelessModel";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHelperPose,
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkinCorrectives,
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
import type { IContactMesh } from "./IContactMesh";
import type { IContactPoseResult } from "./IContactPoseResult";
import type { IContactPoser } from "./IContactPoser";
import type { IContactRestUpdate } from "./IContactRestUpdate";
import type { IContactShapePatch } from "./IContactShapePatch";
import type { IContactTargetTable } from "./IContactTargetTable";
import type { ICorrectedCopies } from "./ICorrectedCopies";
import type { ICorrectedRestSurface } from "./ICorrectedRestSurface";
import type { IPreparedRenderContact } from "./IPreparedRenderContact";
import type { ISkinSurface } from "./ISkinSurface";
import type { ITransportedRegionIndexResult } from "./ITransportedRegionIndexResult";
import type { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { createContactGeometry } from "./createContactGeometry";
import { createTransportedRegionIndex } from "./createTransportedRegionIndex";
import { hasContactRegionOverlap } from "./hasContactRegionOverlap";
import { prepareCorrectedRestSurface } from "./prepareCorrectedRestSurface";
import { readContactPoseKey } from "./readContactPoseKey";
import { updateContactTargetTable } from "./updateContactTargetTable";

const EMPTY_INT32: Int32Array = new Int32Array(0);
const EMPTY_INT16: Int16Array = new Int16Array(0);
const EMPTY_FLOAT64: Float64Array = new Float64Array(0);

/** Steps from zero to the end of a signed 16-bit number. */
const INT16_STEPS: number = 32_767;

/**
 * Poses whose results stay. A film frame draws one pose, measures the motion
 * from another, and draws the first again.
 */
const KEPT_POSES: number = 2;

/**
 * Bind one field projector to the original mesh and index each occurrence
 * of its vertices across the pieces, including duplicates at shared seams.
 */
export function prepareRenderContact(
  source: IAutoMovieMesh,
  skeleton: IAutoMovieSkeleton,
  geometries: readonly THREE.BufferGeometry[],
): IPreparedRenderContact {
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
  const correctives: IAutoMovieMeshSkinCorrectives | undefined =
    source.skin?.correctives;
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
          (target: IAutoMovieMeshMorphTarget): IAutoMovieMeshMorphTarget => {
            if (target.normals === null) return target;
            const srcNormals: ArrayLike<number> = target.normals;
            const quantized: Float32Array = new Float32Array(srcNormals.length);
            for (let i: number = 0; i < srcNormals.length; ++i)
              quantized[i] = THREE.DataUtils.fromHalfFloat(
                THREE.DataUtils.toHalfFloat(srcNormals[i]!),
              );
            return { ...target, normals: quantized };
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
  const rest: readonly IAutoMovieResolvedBone[] =
    statelessModel().prepareSkinContact({
      mesh: contactSource,
      skeleton,
    }).restBones;

  // Validate structural contact/strain contracts eagerly so invalid meshes fail
  // at prepare time, while deferring heavy HRBF grid sampling (`prepareRegionIndex`)
  // and per-region skinner setup (`prepareMeshContact`) until the first frame
  // that actually requires strain or encounters an overlapping contact pair.
  if (contact === undefined && !hasStrain && correctives === undefined)
    throw new Error(
      "Mesh contact needs a mesh with contact, strain or correctives.",
    );
  if (hasStrain && correctives !== undefined)
    throw new Error("A skin takes either strain or correctives.");
  if (source.skin === null)
    throw new Error("Mesh contact needs a skinned mesh.");
  if (contact !== undefined) {
    if (contact.clearance < 0)
      throw new Error("Implicit contact needs a nonnegative clearance.");
    const regionCount: number = contact.regions.length;
    for (const [a, b] of contact.pairs) {
      if (a === b || a < 0 || b < 0 || a >= regionCount || b >= regionCount)
        throw new Error("Implicit contact pairs need two distinct regions.");
    }
  }

  let baseRegionIndex:
    | AutoMovieGeometryImplicitSkinning.IRegionIndex
    | undefined;
  function ensureBaseRegionIndex():
    | AutoMovieGeometryImplicitSkinning.IRegionIndex
    | undefined {
    if (contact === undefined) return undefined;
    if (baseRegionIndex === undefined) {
      // Share one immutable pair-independent region index across the template and
      // every reshaped instance so live drags reuse pre-sampled 32^3 HRBF grids
      // through closed-form bone-local transport without re-baking (#5154).
      baseRegionIndex = AutoMovieGeometryImplicitSkinning.prepareRegionIndex({
        regions: contact.regions,
        restPositions: sourcePositions,
        vertexRegions: contact.vertexRegions,
        indices: sourceIndices,
        restNormals: sourceNormals,
      });
    }
    return baseRegionIndex;
  }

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
      const box: Float64Array = new Float64Array(6);
      box[0] = minX;
      box[1] = minY;
      box[2] = minZ;
      box[3] = maxX;
      box[4] = maxY;
      box[5] = maxZ;
      localBounds[r] = box;
    }
    templateLocalBounds = localBounds;
    return { members, localBounds };
  }

  let factory: AutoMovieGeometryImplicitSkinning.IMeshContact | undefined;
  function ensureTemplateFactory(): AutoMovieGeometryImplicitSkinning.IMeshContact {
    if (factory === undefined) {
      const index:
        | AutoMovieGeometryImplicitSkinning.IRegionIndex
        | undefined = ensureBaseRegionIndex();
      factory = AutoMovieGeometryImplicitSkinning.prepareMeshContact(
        contactSource,
        rest,
        skeleton.helpers,
        index === undefined ? undefined : { index },
      );
    }
    return factory;
  }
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
  const bindCorrected: ReturnType<typeof prepareCorrectedRestSurface> | undefined =
    correctives === undefined
      ? undefined
      : prepareCorrectedRestSurface(
          correctives.moved,
          sourceIndices,
          vertexCount,
          AutoMovieGeometrySkinning.resolveSmoothVertices(contactSource),
        );
  // A mesh without normals draws the ones its whole geometry was shaded with.
  let drawnNormals: ArrayLike<number> | undefined;
  function readDrawnNormals(): ArrayLike<number> {
    if (drawnNormals !== undefined) return drawnNormals;
    const out: Float32Array = new Float32Array(3 * vertexCount);
    for (let v: number = 0; v < vertexCount; ++v) {
      const at: number = first[v]!;
      if (at === -1) continue;
      const normal: THREE.BufferAttribute = geometries[
        piece[at]!
      ]!.getAttribute("normal") as THREE.BufferAttribute;
      const local: number = at - starts[piece[at]!]!;
      out[3 * v] = normal.getX(local);
      out[3 * v + 1] = normal.getY(local);
      out[3 * v + 2] = normal.getZ(local);
    }
    drawnNormals = out;
    return out;
  }
  return bind;

  function bind(
    meshes: readonly PosedSkinnedMesh[],
    owned?: THREE.BufferGeometry[],
  ): IContactRestUpdate {
    const read: ReturnType<
      typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights
    > = AutoMovieGeometrySkinning.prepareMorphTargetWeights(targets);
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
    // A model without an owner list draws the mesh's own buffers, which the
    // rest shape is read back from.
    if (owned === undefined)
      for (const { geometry } of meshes)
        for (const [name, values] of [
          ["position", sourcePositions],
          ["normal", sourceNormals],
        ] as const) {
          const attribute: THREE.BufferAttribute = geometry.getAttribute(
            name,
          ) as THREE.BufferAttribute;
          if (attribute.array === values)
            geometry.setAttribute(name, attribute.clone());
        }
    let previous: Int32Array = EMPTY_INT32;
    /** Rest displacement of each entry of `previous` after a solve, xyz. */
    let shifts: Float64Array = EMPTY_FLOAT64;
    /** Results of the latest poses on this shape, the latest first. */
    const kept: IContactPoseResult[] = [];
    let correct:
      | ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets>
      | undefined;
    let light:
      | ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinNormals>
      | undefined;
    let corrected: ICorrectedRestSurface | undefined;
    let displaced: boolean = false;
    /** Where `miss` sums a surface's distance from a line, zeros between calls. */
    let strays: Float64Array | undefined;
    let correctedCopies: ICorrectedCopies[] | undefined;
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
      | AutoMovieGeometryImplicitSkinning.IRegionIndex
      | undefined = undefined;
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
        write(previous, "position", corrected?.positions ?? restPositions);
        previous = EMPTY_INT32;
        shifts = EMPTY_FLOAT64;
      }
      if (shaded !== undefined && restNormals !== null) {
        write(shaded, "normal", restNormals);
        shaded = undefined;
      }
      flush();
    }

    /** Replace the last pose's contact displacement with this pose's. */
    function draw(
      vertices: Int32Array,
      positions: Float64Array,
      normalVertices?: Int32Array,
    ): void {
      if (previous.length === 0 && vertices.length === 0) return;
      const base: ArrayLike<number> = corrected?.positions ?? restPositions;
      write(previous, "position", base);
      if (shaded && restNormals !== null) write(shaded, "normal", restNormals);
      write(vertices, "position", base, positions);
      if (normalVertices) write(normalVertices, "normal", normals!);
      shaded = normalVertices;
      previous = vertices;
      shifts = positions;
      flush();
    }

    function flush(): void {
      for (const buffer of dirty) buffer.needsUpdate = true;
      dirty.clear();
    }

    /**
     * Displace the drawn rest shape by the skin's corrective network and the
     * fairing of its folds, which vanish at the rest pose, and return the
     * displacements for the contact projection that starts from the same
     * surface.
     */
    function applyCorrectives(
      resolved: readonly IAutoMovieResolvedBone[],
      helpers: readonly IAutoMovieHelperPose[] | undefined,
      known: Float64Array | undefined,
    ): Float64Array | undefined {
      if (correctives === undefined || bindCorrected === undefined)
        return undefined;
      const resting: boolean = sameResolvedBones(currentRest, resolved);
      if (resting && !displaced) return undefined;
      corrected ??= bindCorrected(
        restPositions,
        restNormals ?? readDrawnNormals(),
      );
      correct ??= AutoMovieGeometrySkinning.prepareSkinOffsets(
        { ...contactSource, positions: restPositions as number[] },
        currentRest,
        currentSkeleton.helpers,
      );
      const offsets: Float64Array | null = resting
        ? null
        : (known ?? correct(resolved, helpers));
      corrected.move(offsets, (out: Float64Array): void => {
        light ??= AutoMovieGeometrySkinning.prepareSkinNormals(
          {
            ...contactSource,
            positions: restPositions as number[],
            normals: restNormals as number[] | null,
          },
          corrected!.vertices,
          currentRest,
          currentSkeleton.helpers,
        );
        light(resolved, offsets!, out, helpers);
      });
      displaced = !resting;
      if (previous.length !== 0) {
        write(previous, "position", corrected.positions);
        previous = EMPTY_INT32;
        shifts = EMPTY_FLOAT64;
      }
      writeCorrected(corrected);
      flush();
      return offsets ?? undefined;
    }

    /** Copy what the last solve left on the rest surface. */
    function surface(): ISkinSurface {
      let values: Int16Array = EMPTY_INT16;
      let unit: number = 0;
      if (bindCorrected !== undefined) {
        const { vertices, positions, normals: shading }: ICorrectedRestSurface =
          (corrected ??= bindCorrected(
            restPositions,
            restNormals ?? readDrawnNormals(),
          ));
        for (let i: number = 0; i < vertices.length; ++i)
          for (let at: number = 3 * vertices[i]!, k: number = at; k < at + 3; ++k)
            unit = Math.max(unit, Math.abs(positions[k]! - restPositions[k]!));
        unit /= INT16_STEPS;
        values = new Int16Array(6 * vertices.length);
        for (let i: number = 0; i < vertices.length; ++i) {
          const at: number = 3 * vertices[i]!;
          for (let k: number = 0; k < 3; ++k) {
            if (unit !== 0)
              values[6 * i + k] = Math.round(
                (positions[at + k]! - restPositions[at + k]!) / unit,
              );
            values[6 * i + 3 + k] = Math.round(shading[at + k]! * INT16_STEPS);
          }
        }
      }
      const lit: Int32Array =
        shaded === undefined || restNormals === null ? EMPTY_INT32 : shaded;
      const turns: Float32Array = new Float32Array(3 * lit.length);
      for (let i: number = 0; i < lit.length; ++i)
        for (let k: number = 0; k < 3; ++k) {
          const at: number = 3 * lit[i]! + k;
          turns[3 * i + k] = normals![at]! - restNormals![at]!;
        }
      return { corrected: values, unit, vertices: previous, shifts, shaded: lit, turns };
    }

    /** Draw the straight mix of two solved surfaces. */
    function mix(from: ISkinSurface, to: ISkinSurface, share: number): void {
      // The vertices outside the correctives' reach return to rest first.
      if (previous.length !== 0) write(previous, "position", restPositions);
      if (shaded !== undefined && restNormals !== null)
        write(shaded, "normal", restNormals);
      if (corrected !== undefined) {
        const a: Int16Array = from.corrected;
        const b: Int16Array = to.corrected;
        const p: number = (1 - share) * from.unit;
        const q: number = share * to.unit;
        const m: number = (1 - share) / INT16_STEPS;
        const n: number = share / INT16_STEPS;
        const copies: readonly ICorrectedCopies[] = copiesOf(corrected);
        for (let region: number = 0; region < copies.length; ++region) {
          const { local, vertices, entries, low, high }: ICorrectedCopies =
            copies[region]!;
          if (local.length === 0) continue;
          const geometry: THREE.BufferGeometry = ownGeometry(region);
          const position: THREE.BufferAttribute = geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;
          const normal: THREE.BufferAttribute = geometry.getAttribute(
            "normal",
          ) as THREE.BufferAttribute;
          const points: THREE.TypedArray = position.array;
          const shading: THREE.TypedArray = normal.array;
          for (let i: number = 0; i < local.length; ++i) {
            const at: number = 3 * local[i]!;
            const v: number = 3 * vertices[i]!;
            const e: number = 6 * entries[i]!;
            points[at] = restPositions[v]! + p * a[e]! + q * b[e]!;
            points[at + 1] = restPositions[v + 1]! + p * a[e + 1]! + q * b[e + 1]!;
            points[at + 2] = restPositions[v + 2]! + p * a[e + 2]! + q * b[e + 2]!;
            shading[at] = m * a[e + 3]! + n * b[e + 3]!;
            shading[at + 1] = m * a[e + 4]! + n * b[e + 4]!;
            shading[at + 2] = m * a[e + 5]! + n * b[e + 5]!;
          }
          mark(position, low, high);
          mark(normal, low, high);
        }
        displaced = true;
      }
      for (const [surface, weight] of [
        [from, 1 - share],
        [to, share],
      ] as const) {
        if (weight === 0) continue;
        add(surface.vertices, "position", surface.shifts, weight);
        add(surface.shaded, "normal", surface.turns, weight);
      }
      previous = join(from.vertices, to.vertices);
      shaded = hasStrain ? join(from.shaded, to.shaded) : undefined;
      shifts = EMPTY_FLOAT64;
      flush();
    }

    /** Add a share of a sparse change to every drawn copy. */
    function add(
      vertices: Int32Array,
      name: "position" | "normal",
      by: ArrayLike<number>,
      share: number,
    ): void {
      for (let i: number = 0; i < vertices.length; ++i)
        for (let at: number = first[vertices[i]!]!; at !== -1; at = next[at]!) {
          const region: number = piece[at]!;
          const attribute: THREE.BufferAttribute = ownGeometry(
            region,
          ).getAttribute(name) as THREE.BufferAttribute;
          const local: number = at - starts[region]!;
          for (let k: number = 0; k < 3; ++k)
            attribute.array[3 * local + k]! += share * by[3 * i + k]!;
          mark(attribute, local, local);
        }
    }

    /** Largest distance of a solved surface from the mix of two others. */
    function miss(
      from: ISkinSurface,
      to: ISkinSurface,
      share: number,
      solved: ISkinSurface,
    ): number {
      const off: Float64Array = (strays ??= new Float64Array(3 * vertexCount));
      const reach: ArrayLike<number> = corrected?.vertices ?? EMPTY_INT32;
      const p: number = (1 - share) * from.unit;
      const q: number = share * to.unit;
      const r: number = solved.unit;
      const [a, b, c]: Int16Array[] = [from.corrected, to.corrected, solved.corrected];
      for (let i: number = 0; i < reach.length; ++i) {
        const at: number = 3 * reach[i]!;
        const e: number = 6 * i;
        for (let k: number = 0; k < 3; ++k)
          off[at + k] = p * a![e + k]! + q * b![e + k]! - r * c![e + k]!;
      }
      const pressed = [[from, 1 - share], [to, share], [solved, -1]] as const;
      for (const [{ vertices, shifts: by }, weight] of pressed)
        for (let i: number = 0; i < vertices.length; ++i)
          for (let k: number = 0; k < 3; ++k)
            off[3 * vertices[i]! + k]! += weight * by[3 * i + k]!;
      let square: number = 0;
      for (const vertices of [reach, ...pressed.map(([{ vertices }]) => vertices)])
        for (let i: number = 0; i < vertices.length; ++i) {
          const at: number = 3 * vertices[i]!;
          square = Math.max(
            square,
            off[at]! * off[at]! + off[at + 1]! * off[at + 1]! + off[at + 2]! * off[at + 2]!,
          );
        }
      // The next call reads zeros outside the correctives' reach.
      for (const [{ vertices }] of pressed)
        for (let i: number = 0; i < vertices.length; ++i)
          off.fill(0, 3 * vertices[i]!, 3 * vertices[i]! + 3);
      return Math.sqrt(square);
    }

    /** The kept result of an equal pose, which becomes the latest. */
    function recall(
      key: readonly (string | number)[],
    ): IContactPoseResult | undefined {
      const at: number = kept.findIndex(
        (one: IContactPoseResult): boolean =>
          one.key.length === key.length &&
          one.key.every(
            (value: string | number, i: number): boolean => value === key[i],
          ),
      );
      if (at === -1) return undefined;
      const [found]: IContactPoseResult[] = kept.splice(at, 1);
      kept.unshift(found!);
      return found;
    }

    /** Keep a new pose's result in place of the oldest one. */
    function keep(result: IContactPoseResult): void {
      const oldest: IContactPoseResult | undefined =
        kept.length === KEPT_POSES ? kept.pop() : undefined;
      // The network writes every pose into one buffer.
      if (result.offsets !== undefined) {
        const copy: Float64Array =
          oldest?.offsets ?? new Float64Array(result.offsets.length);
        copy.set(result.offsets);
        result.offsets = copy;
      }
      kept.unshift(result);
    }

    /** List each piece's copies of the vertices the correctives can change. */
    function copiesOf(surface: ICorrectedRestSurface): readonly ICorrectedCopies[] {
      return (correctedCopies ??= geometries.map(
        (_: THREE.BufferGeometry, region: number): ICorrectedCopies => {
          const local: number[] = [];
          const vertices: number[] = [];
          const entries: number[] = [];
          surface.vertices.forEach((v: number, entry: number): void => {
            for (let at: number = first[v]!; at !== -1; at = next[at]!)
              if (piece[at] === region) {
                local.push(at - starts[region]!);
                vertices.push(v);
                entries.push(entry);
              }
          });
          return {
            local: Int32Array.from(local),
            vertices: Int32Array.from(vertices),
            entries: Int32Array.from(entries),
            low: local.reduce((a: number, b: number) => Math.min(a, b), Infinity),
            high: local.reduce((a: number, b: number) => Math.max(a, b), -1),
          };
        },
      ));
    }

    /** Write every copy of the vertices the correctives can change. */
    function writeCorrected(surface: ICorrectedRestSurface): void {
      copiesOf(surface).forEach(
        ({ local, vertices, low, high }: ICorrectedCopies, region: number) => {
          if (local.length === 0) return;
          const geometry: THREE.BufferGeometry = ownGeometry(region);
          for (const [name, values] of [
            ["position", surface.positions],
            ["normal", surface.normals],
          ] as const) {
            const attribute: THREE.BufferAttribute = geometry.getAttribute(
              name,
            ) as THREE.BufferAttribute;
            for (let i: number = 0; i < local.length; ++i) {
              const at: number = 3 * vertices[i]!;
              attribute.setXYZ(
                local[i]!,
                values[at]!,
                values[at + 1]!,
                values[at + 2]!,
              );
            }
            mark(attribute, low, high);
          }
        },
      );
    }

    /** One piece's geometry, detached from its template before the first write. */
    function ownGeometry(region: number): THREE.BufferGeometry {
      const mesh: PosedSkinnedMesh = meshes[region]!;
      if (owned !== undefined && mesh.geometry === geometries[region]) {
        mesh.geometry = createContactGeometry(
          mesh.geometry,
          normals !== undefined || correctives !== undefined,
        );
        owned.push(mesh.geometry);
      }
      return mesh.geometry;
    }

    /** Set the pose-driven morph targets and return their weights. */
    function drive(pose: IAutoMoviePose): (number | undefined)[] {
      const driven: (number | undefined)[] = read(pose);
      for (const [influences, local, full] of slots)
        for (let i: number = 0; i < local.length; ++i)
          influences[local[i]!] = driven[full[i]!] ?? 0;
      return driven;
    }

    function instantiate(): IContactPoser {
      let activeProject:
        | AutoMovieGeometryImplicitSkinning.IProjectMeshContact
        | undefined = undefined;
      function solve(
        pose: IAutoMoviePose,
        resolved: readonly IAutoMovieResolvedBone[],
        onContact?: Parameters<IContactPoser>[2],
      ): void {
        const driven: (number | undefined)[] = drive(pose);

        const start: number = onContact === undefined ? 0 : performance.now();

        if (dirtyRest) {
          currentRest = statelessModel().prepareSkinContact({
            mesh: contactSource,
            skeleton: currentSkeleton,
          }).restBones;
          dirtyRest = false;
        }

        // Strain writes the normals of each pose into one shared buffer.
        const key: (string | number)[] | undefined = hasStrain
          ? undefined
          : readContactPoseKey(resolved, pose.helpers, resolvedWeights());
        const known: IContactPoseResult | undefined =
          key === undefined ? undefined : recall(key);
        const offsets: Float64Array | undefined = applyCorrectives(
          resolved,
          pose.helpers,
          known?.offsets,
        );
        if (known !== undefined) {
          draw(known.vertices, known.positions);
          onContact?.(
            onContact === undefined ? 0 : performance.now() - start,
            known.regions,
            known.vertices.length,
          );
          return;
        }
        if (!hasStrain && contact === undefined) {
          remember(0, EMPTY_INT32, EMPTY_FLOAT64);
          onContact?.(
            onContact === undefined ? 0 : performance.now() - start,
            0,
            0,
          );
          return;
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

        if (dirtyRegionBounds && contact !== undefined) {
          if (positionsEdited) {
            const { members, localBounds } = ensureTemplateRegionLocalBounds();
            const transported: ITransportedRegionIndexResult =
              createTransportedRegionIndex(
                contact,
                (): AutoMovieGeometryImplicitSkinning.IRegionIndex =>
                  ensureBaseRegionIndex()!,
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
            currentRegionIndex = undefined;
          }
          dirtyRegionBounds = false;
        }

        // For contact-only meshes, run the exact carrier-AABB broad-phase on
        // every playback and drag frame before touching `prepareMeshContact` or
        // per-region skinners (bit-identical to `prepareImplicitRegions.place`
        // returning false).
        if (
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
          remember(0, EMPTY_INT32, EMPTY_FLOAT64);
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
            ownedTargets !== null
              ? ownedTargets.targets
              : templateContactTargets;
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
          const indexForProjector:
            | AutoMovieGeometryImplicitSkinning.IRegionIndex
            | undefined = currentRegionIndex ?? ensureBaseRegionIndex();
          const nextFactory: AutoMovieGeometryImplicitSkinning.IMeshContact =
            AutoMovieGeometryImplicitSkinning.prepareMeshContact(
              updatedContactSource,
              currentRest,
              currentSkeleton.helpers,
              indexForProjector === undefined
                ? undefined
                : { index: indexForProjector },
            );
          activeProject = nextFactory.instantiate();
          dirtyProjector = false;
        } else if (activeProject === undefined) {
          activeProject = ensureTemplateFactory().instantiate();
        }

        const {
          regions,
          vertices,
          positions,
          normalVertices,
        }: AutoMovieGeometryImplicitSkinning.IDisplacement = activeProject(
          resolved,
          driven,
          pose.helpers,
          normals,
          expressions.length === 0 ? undefined : resolvedWeights,
          offsets,
        );
        draw(vertices, positions, normalVertices);
        remember(regions, vertices, positions);
        onContact?.(
          onContact === undefined ? 0 : performance.now() - start,
          regions,
          vertices.length,
        );

        // Strain acts on the driven skin. Contact and normal reconstruction
        // also need the authored shapes, when they visit this part.
        function resolvedWeights(): (number | undefined)[] {
          const complete: (number | undefined)[] = driven.slice();
          for (const [weights, local, sourceIndex] of expressions)
            complete[sourceIndex] = weights[local];
          return complete;
        }

        function remember(
          visited: number,
          moved: Int32Array,
          displacement: Float64Array,
        ): void {
          if (key === undefined) return;
          keep({
            key,
            offsets,
            regions: visited,
            vertices: moved,
            positions: displacement,
          });
        }
      }
      return Object.assign(solve, {
        surface,
        replay: (
          pose: IAutoMoviePose,
          from: ISkinSurface,
          to: ISkinSurface,
          share: number,
        ): void => {
          drive(pose);
          mix(from, to, share);
        },
        miss,
      });
    }

    return (patch: IContactShapePatch): void => {
      kept.length = 0;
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
        shifts = EMPTY_FLOAT64;
        shaded = undefined;
        corrected?.reset(restPositions, restNormals ?? readDrawnNormals());
        correct = undefined;
        light = undefined;
        displaced = false;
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
        correct = undefined;
        light = undefined;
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
      if (delta === undefined) {
        for (let i: number = 0; i < vertices.length; ++i) {
          const v: number = vertices[i]!;
          const o: number = 3 * v;
          const x: number = values[o]!;
          const y: number = values[o + 1]!;
          const z: number = values[o + 2]!;
          for (let at: number = first[v]!; at !== -1; at = next[at]!) {
            const region: number = piece[at]!;
            const attribute: THREE.BufferAttribute = ownGeometry(
              region,
            ).getAttribute(name) as THREE.BufferAttribute;
            const local: number = at - starts[region]!;
            attribute.setXYZ(local, x, y, z);
            mark(attribute, local, local);
          }
        }
      } else {
        for (let i: number = 0; i < vertices.length; ++i) {
          const v: number = vertices[i]!;
          const o: number = 3 * v;
          const d: number = 3 * i;
          const x: number = values[o]! + delta[d]!;
          const y: number = values[o + 1]! + delta[d + 1]!;
          const z: number = values[o + 2]! + delta[d + 2]!;
          for (let at: number = first[v]!; at !== -1; at = next[at]!) {
            const region: number = piece[at]!;
            const attribute: THREE.BufferAttribute = ownGeometry(
              region,
            ).getAttribute(name) as THREE.BufferAttribute;
            const local: number = at - starts[region]!;
            attribute.setXYZ(local, x, y, z);
            mark(attribute, local, local);
          }
        }
      }
    }

    /** Queue the upload of a span of vertices, both ends included. */
    function mark(
      attribute: THREE.BufferAttribute,
      low: number,
      high: number,
    ): void {
      dirty.add(attribute);
      // Keep changes pending across poses when the piece has been culled,
      // preserve any pending full-buffer upload (e.g. from `writeRestShapeGeometry`),
      // and coalesce near-adjacent contact sites into separate compact ranges so
      // two distant sites never force an upload of the untouched span between them.
      const start: number = 3 * low;
      const end: number = 3 * high + 3;
      const totalFloats: number = attribute.count * attribute.itemSize;
      const ranges: THREE.BufferAttribute["updateRanges"] =
        attribute.updateRanges;
      if (
        ranges.length === 1 &&
        ranges[0]!.start === 0 &&
        ranges[0]!.count >= totalFloats
      )
        return;
      const MERGE_GAP_FLOATS: number = 192;
      const MAX_CONTACT_RANGES: number = 16;
      for (let r: number = 0; r < ranges.length; ++r) {
        const existing: THREE.BufferAttribute["updateRanges"][number] =
          ranges[r]!;
        const existingEnd: number = existing.start + existing.count;
        if (
          start <= existingEnd + MERGE_GAP_FLOATS &&
          end >= existing.start - MERGE_GAP_FLOATS
        ) {
          let targetIndex: number = r;
          let mergedStart: number =
            start < existing.start ? start : existing.start;
          let mergedEnd: number = end > existingEnd ? end : existingEnd;
          // Three.js `WebGLAttributes` already sorts and merges overlapping or
          // adjacent (gap <= 1) ranges before `gl.bufferSubData`; scanning all
          // `j !== targetIndex` here keeps the pending `updateRanges` array
          // compact (<= MAX_CONTACT_RANGES) across `MERGE_GAP_FLOATS` gaps and
          // collapses pre-existing mixed-origin overlaps (e.g. from
          // `writeRestShapeGeometry`) touched by the active range.
          let absorbed: boolean = true;
          while (absorbed) {
            absorbed = false;
            for (let j: number = ranges.length - 1; j >= 0; --j) {
              if (j === targetIndex) continue;
              const other: THREE.BufferAttribute["updateRanges"][number] =
                ranges[j]!;
              const otherEnd: number = other.start + other.count;
              if (
                other.start <= mergedEnd + MERGE_GAP_FLOATS &&
                otherEnd >= mergedStart - MERGE_GAP_FLOATS
              ) {
                if (other.start < mergedStart) mergedStart = other.start;
                if (otherEnd > mergedEnd) mergedEnd = otherEnd;
                ranges.splice(j, 1);
                if (j < targetIndex) targetIndex -= 1;
                absorbed = true;
              }
            }
          }
          ranges[targetIndex]!.start = mergedStart;
          ranges[targetIndex]!.count = mergedEnd - mergedStart;
          return;
        }
      }
      if (ranges.length < MAX_CONTACT_RANGES) {
        attribute.addUpdateRange(start, end - start);
        return;
      }
      let bestIndex: number = 0;
      let bestGap: number = Infinity;
      for (let r: number = 0; r < ranges.length; ++r) {
        const existing: THREE.BufferAttribute["updateRanges"][number] =
          ranges[r]!;
        const existingEnd: number = existing.start + existing.count;
        const gap: number =
          start > existingEnd
            ? start - existingEnd
            : existing.start > end
              ? existing.start - end
              : 0;
        if (gap < bestGap) {
          bestGap = gap;
          bestIndex = r;
        }
      }
      const target: THREE.BufferAttribute["updateRanges"][number] =
        ranges[bestIndex]!;
      const targetEnd: number = target.start + target.count;
      const mergedStart: number =
        start < target.start ? start : target.start;
      const mergedEnd: number = end > targetEnd ? end : targetEnd;
      target.start = mergedStart;
      target.count = mergedEnd - mergedStart;
    }
  }
}

function join(a: Int32Array, b: Int32Array): Int32Array {
  const out: Int32Array = new Int32Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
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
