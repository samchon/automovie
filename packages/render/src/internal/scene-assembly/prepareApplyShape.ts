import type {
  AutoMovieHumanoidBone,
  IAutoMovieAxisFrame,
  IAutoMovieBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDetachedGpuBytes } from "../../scene/assembly/IAutoMovieRenderDetachedGpuBytes";
import type { IAutoMovieRenderShapeUpdate } from "../../scene/geometry/IAutoMovieRenderShapeUpdate";
import type { IAutoMovieRenderShapeDiagnostics } from "../../scene/inspection/IAutoMovieRenderShapeDiagnostics";
import type { IAutoMovieRenderShapeMorphDelta } from "../../scene/skeletal/IAutoMovieRenderShapeMorphDelta";
import type { IRestBoneInversesWorkspace } from "../skeletal-pose/IRestBoneInversesWorkspace";
import { invalidateSkinnedPose } from "../skeletal-pose/invalidateSkinnedPose";
import { readHelperSkinBone } from "../skeletal-pose/readHelperSkinBone";
import { writeRestBoneInverses } from "../skeletal-pose/writeRestBoneInverses";
import type { IPartMorphSupport } from "./IPartMorphSupport";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapeRig } from "./IPreparedShapeRig";
import type { IShapeMorphDeltaWorkspace } from "./IShapeMorphDeltaWorkspace";
import type { IShapeMorphWriteStats } from "./IShapeMorphWriteStats";
import type { IShapeRestWriteStats } from "./IShapeRestWriteStats";
import type { IShapeRestWriteWorkspace } from "./IShapeRestWriteWorkspace";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { buildPartMorphSupport } from "./buildPartMorphSupport";
import { widenShapeMorphs } from "./widenShapeMorphs";
import { writeRestShapeGeometry } from "./writeRestShapeGeometry";
import { writeShapeMorphDeltas } from "./writeShapeMorphDeltas";

/** Rest local transform of a helper's stretch bone: the frame's own origin. */
const IDENTITY_REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

/**
 * Bind one instance's rest-shape writer: the pieces each part scatters into,
 * the owned geometries detached clones join, the owned CSR morph layouts
 * detached delta updates join, and the rig whose inverse binds and pose writer
 * follow bone rest frames (#5154).
 *
 * An update validates every field before mutating any state, rewrites rest
 * positions and normals through {@link writeRestShapeGeometry}, gives the morph
 * layouts entries for newly moved vertices through {@link widenShapeMorphs}, writes
 * optional tangent-frame transported morph deltas through
 * {@link writeShapeMorphDeltas}, rebases each contact binding's write bases
 * onto the new rest and refreshes inverse binds through
 * {@link writeRestBoneInverses}, then invalidates every skinned pose exactly
 * as `applyPose` does. An update that rewrote anything, or that failed after
 * validation and so may have rewritten part of the rest shape, reports one
 * change through `onChange`.
 *
 * @param root The instance root every rig chain terminates at.
 * @param parts The rewrite target of each drawn part, by part id.
 * @param owned The instance's owned geometries; detached clones join it.
 * @param ownedMorphLayouts The instance's owned sparse morph layouts; detached delta layouts join it.
 * @param rig The rig-side inputs, or null for a model without a skeleton.
 * @param readDetachedGpuBytes Optional lazy reader of cumulative detached GPU
 *   bytes owned by this instance, invoked only when `shape.onDiagnostics` is set.
 * @param onChange Optional observer of each update that changed the rest shape.
 * @returns The instance's `applyShape`.
 */
export function prepareApplyShape(
  root: THREE.Object3D,
  parts: ReadonlyMap<string, IPreparedShapePart>,
  owned: THREE.BufferGeometry[],
  ownedMorphLayouts: ISparseMorphLayout[],
  rig: IPreparedShapeRig | null,
  readDetachedGpuBytes?: () => IAutoMovieRenderDetachedGpuBytes,
  onChange?: () => void,
): (shape: IAutoMovieRenderShapeUpdate) => void {
  const boneIndexByName: Map<AutoMovieHumanoidBone, number> | null =
    rig === null
      ? null
      : new Map(
          rig.skeleton.bones.map(
            (
              b: IAutoMovieBone,
              index: number,
            ): [AutoMovieHumanoidBone, number] => [b.bone, index],
          ),
        );
  const patchedBones: IAutoMovieBone[] | null =
    rig === null ? null : [...rig.skeleton.bones];
  const patchedSkeleton: IAutoMovieSkeleton | null =
    rig === null ? null : { ...rig.skeleton, bones: patchedBones! };
  const restLocals: Map<THREE.Object3D, IAutoMovieTransform> | null =
    rig === null ? null : buildInitialRestLocals(rig);
  const restBoneInversesWorkspace: IRestBoneInversesWorkspace = {
    stamp: 0,
    entries: new Map(),
    position: new THREE.Vector3(),
    rotation: new THREE.Quaternion(),
    unit: new THREE.Vector3(1, 1, 1),
  };
  const normalScratchByPart: Map<string, Float32Array> = new Map();
  const restWriteWorkspace: IShapeRestWriteWorkspace = {
    attributeStates: new Map(),
    lastChanged: false,
  };
  const morphDeltaWorkspace: IShapeMorphDeltaWorkspace = {
    pieceCaches: new Map(),
    vertexSlotScratchByPart: new Map(),
    lastChanged: false,
  };
  const morphSupportByPart: Map<
    IPreparedShapePart,
    Map<string, IPartMorphSupport>
  > = new Map();
  const contactRestPositionsByPart: Map<string, Float64Array> = new Map();
  const contactRestNormalsByPart: Map<string, Float64Array> = new Map();
  let hasBoundRestFrames: boolean = false;
  let lastRestFrames:
    | Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>>
    | undefined;

  return (shape: IAutoMovieRenderShapeUpdate): void => {
    // Refuse every malformed update before anything rewrites, so a rejected
    // drag never leaves the instance half reshaped.
    if (shape.restTransforms !== undefined) {
      if (rig === null)
        throw new Error(
          "rest-shape update carries bone rest frames, but the model has no skeleton",
        );
      for (const bone of Object.keys(
        shape.restTransforms,
      ) as AutoMovieHumanoidBone[])
        if (
          shape.restTransforms[bone] !== undefined &&
          !rig.bones.has(bone)
        )
          throw new Error(
            `rest-shape update references missing bone "${bone}"`,
          );
    }
    if (shape.restFrames !== undefined) {
      if (rig === null)
        throw new Error(
          "rest-shape update carries clinical rest frames, but the model has no skeleton",
        );
      for (const bone of Object.keys(
        shape.restFrames,
      ) as AutoMovieHumanoidBone[])
        if (shape.restFrames[bone] !== undefined && !rig.bones.has(bone))
          throw new Error(
            `rest-shape update restFrames references missing bone "${bone}"`,
          );
    }
    if (shape.normals !== undefined)
      for (const id of shape.normals.keys())
        if (shape.positions === undefined || !shape.positions.has(id))
          throw new Error(
            `rest-shape update carries normals for part "${id}" without positions`,
          );
    if (shape.positions !== undefined) {
      for (const [id, positions] of shape.positions) {
        const part: IPreparedShapePart | undefined = parts.get(id);
        if (part === undefined)
          throw new Error(
            `rest-shape update references missing part "${id}"`,
          );
        if (positions.length !== 3 * part.vertices)
          throw new Error(
            `rest-shape update part "${id}" carries ${positions.length} position components for ${part.vertices} source vertices`,
          );
        const normals: ArrayLike<number> | null =
          shape.normals?.get(id) ?? null;
        if (normals !== null && normals.length !== positions.length)
          throw new Error(
            `rest-shape update part "${id}" carries ${normals.length} normal components against ${positions.length} position components`,
          );
      }
    }
    const grown: Map<
      IPreparedShapePart,
      Map<string, IPartMorphSupport>
    > = new Map();
    if (shape.morphDeltas !== undefined) {
      for (const [id, deltas] of shape.morphDeltas) {
        const part: IPreparedShapePart | undefined = parts.get(id);
        if (part === undefined)
          throw new Error(
            `rest-shape update morphDeltas references missing part "${id}"`,
          );
        let support: Map<string, IPartMorphSupport> | undefined =
          morphSupportByPart.get(part);
        if (support === undefined) {
          support = buildPartMorphSupport(part);
          morphSupportByPart.set(part, support);
        }
        const added: Map<string, IPartMorphSupport> | null =
          validateMorphDeltas(id, part, deltas, support);
        if (added !== null) grown.set(part, added);
      }
    }

    const onDiagnostics:
      | ((diagnostics: IAutoMovieRenderShapeDiagnostics) => void)
      | undefined = shape.onDiagnostics;
    const restStats: IShapeRestWriteStats | undefined =
      onDiagnostics === undefined
        ? undefined
        : {
            restPiecesWritten: 0,
            geometriesDetached: 0,
            restVerticesScattered: 0,
            restUploadBytes: 0,
            normalRecomputeParts: 0,
          };
    const morphStats: IShapeMorphWriteStats | undefined =
      onDiagnostics === undefined
        ? undefined
        : {
            geometriesDetached: 0,
            morphLayoutsDetached: 0,
            morphTargetsWritten: 0,
            morphPosEntriesWritten: 0,
            morphNormEntriesWritten: 0,
            morphUploadBytes: 0,
          };
    let restBonesUpdated: number = 0;
    let skeletonsRebound: number = 0;
    let poseWriterRebound: boolean = false;
    let rewritten: boolean = false;
    let settled: boolean = false;
    try {
      if (shape.restTransforms !== undefined || shape.restFrames !== undefined) {
        const rigOutcome: {
          readonly restBonesUpdated: number;
          readonly poseWriterRebound: boolean;
        } = rewriteRig(rig!, shape.restTransforms, shape.restFrames);
        restBonesUpdated = rigOutcome.restBonesUpdated;
        if (restBonesUpdated > 0) skeletonsRebound = rig!.skeletons.length;
        poseWriterRebound = rigOutcome.poseWriterRebound;
        if (restBonesUpdated > 0 || poseWriterRebound) rewritten = true;
      }
      if (shape.positions !== undefined)
        for (const [id, positions] of shape.positions) {
          const part: IPreparedShapePart = parts.get(id)!;
          const normals: ArrayLike<number> | null =
            shape.normals?.get(id) ?? null;
          let scratch: Float32Array | undefined;
          if (normals === null) {
            scratch = normalScratchByPart.get(id);
            if (scratch === undefined) {
              scratch = new Float32Array(3 * part.vertices);
              normalScratchByPart.set(id, scratch);
            }
          }
          const written: ArrayLike<number> = writeRestShapeGeometry(
            part,
            positions,
            normals,
            owned,
            scratch,
            restStats,
            restWriteWorkspace,
          );
          const contactRestChanged: boolean =
            part.contact !== undefined &&
            updateContactRestSnapshot(
              id,
              positions,
              written,
              contactRestPositionsByPart,
              contactRestNormalsByPart,
            );
          if (restWriteWorkspace.lastChanged || contactRestChanged) {
            part.contact?.({ positions, normals: written });
            rewritten = true;
          }
        }
      if (shape.morphDeltas !== undefined)
        for (const [id, deltas] of shape.morphDeltas) {
          const part: IPreparedShapePart = parts.get(id)!;
          const added: Map<string, IPartMorphSupport> | undefined =
            grown.get(part);
          if (added !== undefined)
            widenShapeMorphs(
              part,
              added,
              morphSupportByPart.get(part)!,
              owned,
              ownedMorphLayouts,
              morphDeltaWorkspace,
              morphStats,
            );
          writeShapeMorphDeltas(
            part,
            deltas,
            owned,
            ownedMorphLayouts,
            morphDeltaWorkspace,
            morphStats,
          );
          if (morphDeltaWorkspace.lastChanged === true) {
            part.contact?.({ morphDeltas: deltas });
            rewritten = true;
          }
        }
      settled = true;
    } finally {
      // Validation preceded every write, so a throw here may leave the rest
      // shape partly rewritten: report it as changed.
      if (rewritten || !settled) onChange?.();
    }
    if (rewritten) invalidateSkinnedPose(root);
    if (onDiagnostics !== undefined) {
      const detachedGpuBytes: IAutoMovieRenderDetachedGpuBytes =
        readDetachedGpuBytes?.() ?? {
          geometryBytes: 0,
          morphEntryBytes: 0,
          totalBytes: 0,
          detachedGeometryCount: 0,
          detachedMorphLayoutCount: 0,
        };
      onDiagnostics({
        restPiecesWritten: restStats!.restPiecesWritten,
        geometriesDetached:
          restStats!.geometriesDetached + morphStats!.geometriesDetached,
        restVerticesScattered: restStats!.restVerticesScattered,
        restUploadBytes: restStats!.restUploadBytes,
        normalRecomputeParts: restStats!.normalRecomputeParts,
        morphLayoutsDetached: morphStats!.morphLayoutsDetached,
        morphTargetsWritten: morphStats!.morphTargetsWritten,
        morphPosEntriesWritten: morphStats!.morphPosEntriesWritten,
        morphNormEntriesWritten: morphStats!.morphNormEntriesWritten,
        morphUploadBytes: morphStats!.morphUploadBytes,
        restBonesUpdated,
        skeletonsRebound,
        poseWriterRebound,
        detachedGpuBytes,
      });
    }
  };

  function rewriteRig(
    target: IPreparedShapeRig,
    restTransforms:
      | Partial<Record<AutoMovieHumanoidBone, IAutoMovieTransform>>
      | undefined,
    restFrames?: Readonly<
      Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    >,
  ): {
    readonly restBonesUpdated: number;
    readonly poseWriterRebound: boolean;
  } {
    // The rest translation is the bone's persistent local position; poses
    // never rewrite it. Rotations stay with the live pose until `applyPose`.
    let updatedBones: number = 0;
    if (restTransforms !== undefined) {
      for (const bone of Object.keys(
        restTransforms,
      ) as AutoMovieHumanoidBone[]) {
        const rest: IAutoMovieTransform | undefined = restTransforms[bone];
        if (rest === undefined) continue;
        const object: THREE.Bone = target.bones.get(bone)!;
        const prevRest: IAutoMovieTransform | undefined = restLocals!.get(
          object,
        );
        if (prevRest !== undefined && sameRestTransform(prevRest, rest))
          continue;
        object.position.set(
          rest.translation.x,
          rest.translation.y,
          rest.translation.z,
        );
        const index: number | undefined = boneIndexByName!.get(bone);
        const original: IAutoMovieBone | undefined =
          index === undefined ? undefined : target.skeleton.bones[index];
        // Snapshot the caller's transform so scratch reuse before the next
        // `applyPose` cannot mutate inverse binds, `rebind`, or contact rests.
        const ownedRest: IAutoMovieTransform =
          original !== undefined && rest === original.rest
            ? original.rest
            : {
                translation: {
                  x: rest.translation.x,
                  y: rest.translation.y,
                  z: rest.translation.z,
                },
                rotation: {
                  x: rest.rotation.x,
                  y: rest.rotation.y,
                  z: rest.rotation.z,
                  w: rest.rotation.w,
                },
                scale: {
                  x: rest.scale.x,
                  y: rest.scale.y,
                  z: rest.scale.z,
                },
              };
        restLocals!.set(object, ownedRest);
        if (index !== undefined && original !== undefined) {
          patchedBones![index] =
            ownedRest === original.rest
              ? original
              : { ...original, rest: ownedRest };
        }
        updatedBones += 1;
      }
    }
    const framesChanged: boolean =
      restFrames !== undefined &&
      (!hasBoundRestFrames || !sameRestFrames(lastRestFrames, restFrames));
    if (updatedBones === 0 && !framesChanged)
      return { restBonesUpdated: 0, poseWriterRebound: false };
    if (updatedBones > 0) {
      writeRestBoneInverses(
        root,
        restLocals!,
        target.skeletons,
        restBoneInversesWorkspace,
      );
      for (const part of parts.values())
        part.contact?.({ skeleton: patchedSkeleton! });
    }
    const nextFramesSnapshot:
      | Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>>
      | undefined =
      restFrames === undefined ? undefined : cloneRestFrames(restFrames);
    if (restFrames !== undefined) {
      hasBoundRestFrames = true;
      lastRestFrames = nextFramesSnapshot;
    }
    target.rebind(patchedSkeleton!, nextFramesSnapshot);
    return { restBonesUpdated: updatedBones, poseWriterRebound: true };
  }
}

function updateContactRestSnapshot(
  partId: string,
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
  positionsByPart: Map<string, Float64Array>,
  normalsByPart: Map<string, Float64Array>,
): boolean {
  let cachedPos: Float64Array | undefined = positionsByPart.get(partId);
  let cachedNorm: Float64Array | undefined = normalsByPart.get(partId);
  let changed: boolean =
    cachedPos === undefined ||
    cachedNorm === undefined ||
    cachedPos.length !== positions.length ||
    cachedNorm.length !== normals.length;
  if (!changed) {
    for (let i: number = 0; i < positions.length; ++i) {
      if (cachedPos![i] !== positions[i] || cachedNorm![i] !== normals[i]) {
        changed = true;
        break;
      }
    }
  }
  if (!changed) return false;
  if (cachedPos === undefined || cachedPos.length !== positions.length) {
    cachedPos = new Float64Array(positions.length);
    positionsByPart.set(partId, cachedPos);
  }
  if (cachedNorm === undefined || cachedNorm.length !== normals.length) {
    cachedNorm = new Float64Array(normals.length);
    normalsByPart.set(partId, cachedNorm);
  }
  for (let i: number = 0; i < positions.length; ++i) {
    cachedPos[i] = positions[i]!;
    cachedNorm[i] = normals[i]!;
  }
  return true;
}

function sameRestTransform(
  a: IAutoMovieTransform,
  b: IAutoMovieTransform,
): boolean {
  return (
    a.translation.x === b.translation.x &&
    a.translation.y === b.translation.y &&
    a.translation.z === b.translation.z &&
    a.rotation.x === b.rotation.x &&
    a.rotation.y === b.rotation.y &&
    a.rotation.z === b.rotation.z &&
    a.rotation.w === b.rotation.w &&
    a.scale.x === b.scale.x &&
    a.scale.y === b.scale.y &&
    a.scale.z === b.scale.z
  );
}

function sameAxisFrame(
  a: IAutoMovieAxisFrame | undefined,
  b: IAutoMovieAxisFrame | undefined,
): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  return a.sign === b.sign && a.neutral === b.neutral;
}

function sameRestFrames(
  a:
    | Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>>
    | undefined,
  b:
    | Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>>
    | undefined,
): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  const keysA: AutoMovieHumanoidBone[] = Object.keys(
    a,
  ) as AutoMovieHumanoidBone[];
  const keysB: AutoMovieHumanoidBone[] = Object.keys(
    b,
  ) as AutoMovieHumanoidBone[];
  if (keysA.length !== keysB.length) return false;
  for (let i: number = 0; i < keysA.length; ++i) {
    const bone: AutoMovieHumanoidBone = keysA[i]!;
    const fa: IAutoMovieRestFrame | undefined = a[bone];
    const fb: IAutoMovieRestFrame | undefined = b[bone];
    if (fa === fb) continue;
    if (fa === undefined || fb === undefined) return false;
    if (
      !sameAxisFrame(fa.flexion, fb.flexion) ||
      !sameAxisFrame(fa.abduction, fb.abduction) ||
      !sameAxisFrame(fa.twist, fb.twist)
    )
      return false;
  }
  return true;
}

function cloneRestFrames(
  frames: Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>>,
): Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>> {
  const out: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>> = {};
  for (const bone of Object.keys(frames) as AutoMovieHumanoidBone[]) {
    const entry: IAutoMovieRestFrame | undefined = frames[bone];
    if (entry === undefined) continue;
    out[bone] = {
      ...(entry.flexion === undefined
        ? {}
        : {
            flexion: {
              sign: entry.flexion.sign,
              neutral: entry.flexion.neutral,
            },
          }),
      ...(entry.abduction === undefined
        ? {}
        : {
            abduction: {
              sign: entry.abduction.sign,
              neutral: entry.abduction.neutral,
            },
          }),
      ...(entry.twist === undefined
        ? {}
        : {
            twist: {
              sign: entry.twist.sign,
              neutral: entry.twist.neutral,
            },
          }),
    };
  }
  return out;
}

function buildInitialRestLocals(
  target: IPreparedShapeRig,
): Map<THREE.Object3D, IAutoMovieTransform> {
  const restLocals: Map<THREE.Object3D, IAutoMovieTransform> = new Map();
  for (const b of target.skeleton.bones) {
    const object: THREE.Bone | undefined = target.bones.get(b.bone);
    if (object !== undefined) restLocals.set(object, b.rest);
  }
  for (const helper of target.skeleton.helpers ?? []) {
    const frame: THREE.Object3D | undefined = target.frames.get(helper.bone);
    if (frame === undefined) continue;
    restLocals.set(frame, helper.rest);
    const stretch: THREE.Object3D | undefined = readHelperSkinBone(frame);
    if (stretch !== undefined) restLocals.set(stretch, IDENTITY_REST);
  }
  for (const { bone, helper } of target.rollHelpers)
    restLocals.set(bone, helper.rest);
  return restLocals;
}

/**
 * Refuse deltas that name no target or vertex of the part, and collect the
 * vertices that a target moves without an entry in the drawn layouts.
 *
 * @returns Those vertices by target name, or null when every one has an entry.
 */
function validateMorphDeltas(
  partId: string,
  part: IPreparedShapePart,
  deltas: readonly IAutoMovieRenderShapeMorphDelta[],
  supportByTarget: ReadonlyMap<string, IPartMorphSupport>,
): Map<string, IPartMorphSupport> | null {
  const grown: Map<string, IPartMorphSupport> = new Map();
  for (const delta of deltas) {
    if (!part.targetNames.has(delta.name))
      throw new Error(
        `rest-shape update part "${partId}" references missing morph target "${delta.name}"`,
      );
    const indices: ArrayLike<number> | null = delta.indices ?? null;
    const expected: number =
      indices === null ? 3 * part.vertices : 3 * indices.length;
    if (delta.positions.length !== expected)
      throw new Error(
        `rest-shape update part "${partId}" morph target "${delta.name}" carries ${delta.positions.length} position delta components, expected ${expected}`,
      );
    const normals: ArrayLike<number> | null = delta.normals ?? null;
    if (normals !== null && normals.length !== expected)
      throw new Error(
        `rest-shape update part "${partId}" morph target "${delta.name}" carries ${normals.length} normal delta components, expected ${expected}`,
      );
    const support: IPartMorphSupport = supportByTarget.get(delta.name)!;
    const count: number = indices === null ? part.vertices : indices.length;
    for (let k: number = 0; k < count; ++k) {
      const v: number = indices === null ? k : indices[k]!;
      if (v < 0 || v >= part.vertices)
        throw new Error(
          `rest-shape update part "${partId}" morph target "${delta.name}" index ${v} is out of range [0, ${part.vertices})`,
        );
      const o: number = 3 * k;
      if (
        hasNonzeroTriple(delta.positions, o) &&
        ((support.posBits[v >>> 5]! >>> (v & 31)) & 1) === 0
      )
        grow(delta.name, "posBits", v);
      if (
        normals !== null &&
        hasNonzeroTriple(normals, o) &&
        ((support.normBits[v >>> 5]! >>> (v & 31)) & 1) === 0
      )
        grow(delta.name, "normBits", v);
    }
  }
  return grown.size === 0 ? null : grown;

  function grow(name: string, channel: keyof IPartMorphSupport, v: number): void {
    let entry: IPartMorphSupport | undefined = grown.get(name);
    if (entry === undefined) {
      const words: number = Math.ceil(part.vertices / 32);
      entry = {
        posBits: new Uint32Array(words),
        normBits: new Uint32Array(words),
      };
      grown.set(name, entry);
    }
    entry[channel][v >>> 5] = entry[channel][v >>> 5]! | (1 << (v & 31));
  }
}

function hasNonzeroTriple(values: ArrayLike<number>, offset: number): boolean {
  const x: number = values[offset]!;
  const y: number = values[offset + 1]!;
  const z: number = values[offset + 2]!;
  return x !== 0 || y !== 0 || z !== 0;
}
