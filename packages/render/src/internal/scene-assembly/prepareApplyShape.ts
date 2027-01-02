import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDetachedGpuBytes } from "../../scene/assembly/IAutoMovieRenderDetachedGpuBytes";
import type { IAutoMovieRenderShapeUpdate } from "../../scene/geometry/IAutoMovieRenderShapeUpdate";
import type { IAutoMovieRenderShapeDiagnostics } from "../../scene/inspection/IAutoMovieRenderShapeDiagnostics";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { IModelSkinDrawing } from "../skeletal-pose/IModelSkinDrawing";
import type { IRestBoneInversesWorkspace } from "../skeletal-pose/IRestBoneInversesWorkspace";
import { invalidateSkinnedPose } from "../skeletal-pose/invalidateSkinnedPose";
import { readModelSkins } from "../skeletal-pose/readModelSkins";
import { writeRestBoneInverses } from "../skeletal-pose/writeRestBoneInverses";
import type { IAdmittedShapeUpdate } from "./IAdmittedShapeUpdate";
import type { IPartMorphSupport } from "./IPartMorphSupport";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapeRig } from "./IPreparedShapeRig";
import type { IRigRest } from "./IRigRest";
import type { IShapeMorphDeltaWorkspace } from "./IShapeMorphDeltaWorkspace";
import type { IShapeMorphWriteStats } from "./IShapeMorphWriteStats";
import type { IShapeRestWriteStats } from "./IShapeRestWriteStats";
import type { IShapeRestWriteWorkspace } from "./IShapeRestWriteWorkspace";
import type { ISkinSlopes } from "./ISkinSlopes";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { admitShapeUpdate } from "./admitShapeUpdate";
import { readRigRest } from "./readRigRest";
import { samePlainValue } from "./samePlainValue";
import { widenShapeMorphs } from "./widenShapeMorphs";
import { writeRestShapeGeometry } from "./writeRestShapeGeometry";
import { writeShapeMorphDeltas } from "./writeShapeMorphDeltas";
import { writeShapeSlopes } from "./writeShapeSlopes";

/**
 * Bind one instance's rest-shape writer: the pieces each part scatters into,
 * the owned geometries detached clones join, the owned CSR morph layouts
 * detached delta updates join, and the rig whose inverse binds and pose writer
 * follow the rest of its links (#5154).
 *
 * An update leaves out what {@link admitShapeUpdate} finds no place for, with a
 * fault on the root for each, before mutating any state. It rewrites rest
 * positions and normals through {@link writeRestShapeGeometry} and the slopes of the
 * weights through {@link writeShapeSlopes}, gives the morph
 * layouts entries for newly moved vertices through {@link widenShapeMorphs}, writes
 * optional tangent-frame transported morph deltas through
 * {@link writeShapeMorphDeltas}, gives the drawing of the skins the new
 * shape and refreshes inverse binds through
 * {@link writeRestBoneInverses}, then invalidates every skinned pose exactly
 * as `applyPose` does. An update that rewrote anything, or that failed and so may
 * have rewritten part of the rest shape, reports one change through `onChange`.
 *
 * @param root The instance root every rig chain terminates at.
 * @param parts The rewrite target of each drawn part, by part id.
 * @param owned The instance's owned geometries; detached clones join it.
 * @param ownedMorphLayouts The instance's owned sparse morph layouts; detached delta layouts join it.
 * @param rig The rig-side inputs, or null for a model without a rig.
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
  const skins: IModelSkinDrawing | null = readModelSkins(root);
  let currentRig: IAutoMovieSkinRig | undefined = rig?.rig;
  /** Where each link rests, worked out for the first new rig. */
  let restLocals: Map<THREE.Object3D, IAutoMovieRigidTransform> | null = null;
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
  const slopesByPart: Map<string, ISkinSlopes> = new Map();
  const contactRestPositionsByPart: Map<string, Float64Array> = new Map();
  const contactRestNormalsByPart: Map<string, Float64Array> = new Map();

  return (given: IAutoMovieRenderShapeUpdate): void => {
    // Every entry is judged before anything rewrites, so one that does not fit
    // never leaves its part half reshaped.
    clearDrawFaults(root, "shape-entry");
    const { shape, grown }: IAdmittedShapeUpdate = admitShapeUpdate(
      given,
      parts,
      rig,
      morphSupportByPart,
      (about, message): void =>
        setDrawFault(root, {
          code: "shape-entry",
          about,
          message: `${message} The rest of the update is drawn.`,
        }),
    );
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
    let drawingChanged: boolean = false;
    let settled: boolean = false;
    try {
      const givenRig: IAutoMovieSkinRig | undefined = shape.rig;
      if (givenRig !== undefined && !samePlainValue(givenRig, currentRig)) {
        if (
          currentRig !== undefined &&
          sameRigIgnoringDrawn(givenRig, currentRig)
        ) {
          const next: IAutoMovieSkinRig = structuredClone(givenRig);
          currentRig = next;
          rig!.replaceRig(next);
          // Drawing metadata invalidates existing bindings, not the pose.
          drawingChanged = true;
        } else {
          restBonesUpdated = rewriteRig(rig!, givenRig);
          if (restBonesUpdated > 0) skeletonsRebound = rig!.skeletons.length;
          poseWriterRebound = true;
          rewritten = true;
        }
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
            skins !== null &&
            skins.has(id) &&
            updateContactRestSnapshot(
              id,
              positions,
              written,
              contactRestPositionsByPart,
              contactRestNormalsByPart,
            );
          if (restWriteWorkspace.lastChanged || contactRestChanged) {
            const slopes: ISkinSlopes | undefined = writeShapeSlopes(
              part,
              positions,
              slopesByPart.get(id),
            );
            if (slopes !== undefined) slopesByPart.set(id, slopes);
            if (skins?.has(id)) skins.reshape(id, positions, written);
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
            if (skins?.has(id)) skins.retarget(id, deltas);
            rewritten = true;
          }
        }
      settled = true;
    } finally {
      // A throw here may leave the rest shape partly rewritten: report it as changed.
      if (drawingChanged || rewritten || !settled) onChange?.();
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

  /** Put every link at the rest of a new rig. @returns How many links rest elsewhere now. */
  function rewriteRig(
    target: IPreparedShapeRig,
    given: IAutoMovieSkinRig,
  ): number {
    // The caller may change its own rig and give it again.
    const next: IAutoMovieSkinRig = structuredClone(given);
    restLocals ??= listRestLocals(target);
    const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(next);
    const rest: IRigRest = readRigRest(poser);
    let moved: number = 0;
    for (const { id, local } of rest.links) {
      const object: THREE.Bone = target.bones.get(id)!;
      if (sameLocal(restLocals.get(object)!, local)) continue;
      // The live turns stay until the next pose.
      object.position.copy(local.position);
      restLocals.set(object, local);
      ++moved;
    }
    if (moved > 0)
      writeRestBoneInverses(
        root,
        restLocals,
        target.skeletons,
        restBoneInversesWorkspace,
      );
    skins?.rebind(next);
    currentRig = next;
    target.rebind(next, poser, rest);
    return moved;
  }
}

/**
 * Metres, or parts of a unit quaternion, by which a link may differ from where it was and
 * stay there. The place of a link in its parent is worked out from places in the model, so it
 * takes a rounding when only the parent moved.
 */
const ROUNDING: number = 1e-12;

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

/** Where every node that a skin binds rests in the one above it. */
function listRestLocals(
  { rest, bones, skeletons }: IPreparedShapeRig,
): Map<THREE.Object3D, IAutoMovieRigidTransform> {
  const locals: Map<THREE.Object3D, IAutoMovieRigidTransform> = new Map(
    rest.links.map(({ id, local }) => [bones.get(id)!, local]),
  );
  // What stands for a link that the rig does not have keeps its place.
  for (const skeleton of skeletons)
    for (const bone of skeleton.bones)
      if (!locals.has(bone))
        locals.set(bone, { position: bone.position.clone(), rotation: bone.quaternion.clone() });
  return locals;
}

function sameLocal(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): boolean {
  return (
    AXES.every((axis): boolean => Math.abs(a.position[axis] - b.position[axis]) <= ROUNDING) &&
    AXES.every((axis): boolean => Math.abs(a.rotation[axis] - b.rotation[axis]) <= ROUNDING) &&
    Math.abs(a.rotation.w - b.rotation.w) <= ROUNDING
  );
}

const AXES = ["x", "y", "z"] as const;

/** Whether two rigs differ only in their links' drawing measurements. */
function sameRigIgnoringDrawn(
  given: IAutoMovieSkinRig,
  current: IAutoMovieSkinRig,
): boolean {
  return samePlainValue(withoutDrawn(given), withoutDrawn(current));
}

function withoutDrawn(rig: IAutoMovieSkinRig): IAutoMovieSkinRig {
  return {
    ...rig,
    rig: {
      ...rig.rig,
      links: rig.rig.links.map(({ drawn: _drawn, ...link }) => link),
    },
  };
}
