import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderShapeMorphDelta } from "../../scene/IAutoMovieRenderShapeMorphDelta";
import type { IAutoMovieRenderShapeUpdate } from "../../scene/IAutoMovieRenderShapeUpdate";
import type { IRestBoneInversesWorkspace } from "../skeletal-pose/IRestBoneInversesWorkspace";
import { invalidateSkinnedPose } from "../skeletal-pose/invalidateSkinnedPose";
import { readHelperSkinBone } from "../skeletal-pose/readHelperSkinBone";
import { writeRestBoneInverses } from "../skeletal-pose/writeRestBoneInverses";
import type { IPartMorphSupport } from "./IPartMorphSupport";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapeRig } from "./IPreparedShapeRig";
import type { IShapeMorphDeltaWorkspace } from "./IShapeMorphDeltaWorkspace";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { buildPartMorphSupport } from "./buildPartMorphSupport";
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
 * positions and normals through {@link writeRestShapeGeometry}, writes
 * optional tangent-frame transported morph deltas through
 * {@link writeShapeMorphDeltas}, rebases each contact binding's write bases
 * onto the new rest and refreshes inverse binds through
 * {@link writeRestBoneInverses}, then invalidates every skinned pose exactly
 * as `applyPose` does.
 *
 * @param root The instance root every rig chain terminates at.
 * @param parts The rewrite target of each drawn part, by part id.
 * @param owned The instance's owned geometries; detached clones join it.
 * @param ownedMorphLayouts The instance's owned sparse morph layouts; detached delta layouts join it.
 * @param rig The rig-side inputs, or null for a model without a skeleton.
 * @returns The instance's `applyShape`.
 */
export function prepareApplyShape(
  root: THREE.Object3D,
  parts: ReadonlyMap<string, IPreparedShapePart>,
  owned: THREE.BufferGeometry[],
  ownedMorphLayouts: ISparseMorphLayout[],
  rig: IPreparedShapeRig | null,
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
  };
  const normalScratchByPart: Map<string, Float64Array> = new Map();
  const morphDeltaWorkspace: IShapeMorphDeltaWorkspace = {
    pieceCaches: new Map(),
    vertexSlotScratchByPart: new Map(),
  };
  const morphSupportByPart: Map<
    IPreparedShapePart,
    Map<string, IPartMorphSupport>
  > = new Map();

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
        validateMorphDeltas(id, part, deltas, support);
      }
    }

    let rewritten: boolean = false;
    if (shape.restTransforms !== undefined || shape.restFrames !== undefined) {
      rewriteRig(rig!, shape.restTransforms, shape.restFrames);
      rewritten = true;
    }
    if (shape.positions !== undefined)
      for (const [id, positions] of shape.positions) {
        const part: IPreparedShapePart = parts.get(id)!;
        const normals: ArrayLike<number> | null =
          shape.normals?.get(id) ?? null;
        let scratch: Float64Array | undefined;
        if (normals === null) {
          scratch = normalScratchByPart.get(id);
          if (scratch === undefined) {
            scratch = new Float64Array(3 * part.vertices);
            normalScratchByPart.set(id, scratch);
          }
        }
        const written: ArrayLike<number> = writeRestShapeGeometry(
          part,
          positions,
          normals,
          owned,
          scratch,
        );
        part.contact?.({ positions, normals: written });
        rewritten = true;
      }
    if (shape.morphDeltas !== undefined)
      for (const [id, deltas] of shape.morphDeltas) {
        const part: IPreparedShapePart = parts.get(id)!;
        writeShapeMorphDeltas(
          part,
          deltas,
          owned,
          ownedMorphLayouts,
          morphDeltaWorkspace,
        );
        part.contact?.({ morphDeltas: deltas });
        rewritten = true;
      }
    if (rewritten) invalidateSkinnedPose(root);
  };

  function rewriteRig(
    target: IPreparedShapeRig,
    restTransforms:
      | Partial<Record<AutoMovieHumanoidBone, IAutoMovieTransform>>
      | undefined,
    restFrames?: Readonly<
      Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    >,
  ): void {
    // The rest translation is the bone's persistent local position; poses
    // never rewrite it. Rotations stay with the live pose until `applyPose`.
    let restsChanged: boolean = false;
    if (restTransforms !== undefined) {
      for (const bone of Object.keys(
        restTransforms,
      ) as AutoMovieHumanoidBone[]) {
        const rest: IAutoMovieTransform | undefined = restTransforms[bone];
        if (rest === undefined) continue;
        const object: THREE.Bone = target.bones.get(bone)!;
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
        restsChanged = true;
      }
    }
    if (restsChanged) {
      writeRestBoneInverses(
        root,
        restLocals!,
        target.skeletons,
        restBoneInversesWorkspace,
      );
      for (const part of parts.values())
        part.contact?.({ skeleton: patchedSkeleton! });
    }
    target.rebind(patchedSkeleton!, restFrames);
  }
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

function validateMorphDeltas(
  partId: string,
  part: IPreparedShapePart,
  deltas: readonly IAutoMovieRenderShapeMorphDelta[],
  supportByTarget: ReadonlyMap<string, IPartMorphSupport>,
): void {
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
    const support: IPartMorphSupport | undefined = supportByTarget.get(
      delta.name,
    );
    const posBits: Uint32Array | null = support?.posBits ?? null;
    const normBits: Uint32Array | null = support?.normBits ?? null;
    const positions: ArrayLike<number> = delta.positions;
    if (indices !== null) {
      for (let k: number = 0; k < indices.length; ++k) {
        const v: number = indices[k]!;
        if (v < 0 || v >= part.vertices)
          throw new Error(
            `rest-shape update part "${partId}" morph target "${delta.name}" index ${v} is out of range [0, ${part.vertices})`,
          );
        const o: number = 3 * k;
        if (hasNonzeroTriple(positions, o)) {
          if (posBits === null || ((posBits[v >>> 5]! >>> (v & 31)) & 1) === 0)
            throw new Error(
              `rest-shape update part "${partId}" morph target "${delta.name}" carries nonzero position delta at vertex ${v} outside the template CSR sparse morph support`,
            );
        }
        if (normals !== null && hasNonzeroTriple(normals, o)) {
          if (
            normBits === null ||
            ((normBits[v >>> 5]! >>> (v & 31)) & 1) === 0
          )
            throw new Error(
              `rest-shape update part "${partId}" morph target "${delta.name}" carries nonzero normal delta at vertex ${v} outside the template CSR sparse morph support`,
            );
        }
      }
    } else {
      for (let v: number = 0; v < part.vertices; ++v) {
        const o: number = 3 * v;
        if (hasNonzeroTriple(positions, o)) {
          if (posBits === null || ((posBits[v >>> 5]! >>> (v & 31)) & 1) === 0)
            throw new Error(
              `rest-shape update part "${partId}" morph target "${delta.name}" carries nonzero position delta at vertex ${v} outside the template CSR sparse morph support`,
            );
        }
        if (normals !== null && hasNonzeroTriple(normals, o)) {
          if (
            normBits === null ||
            ((normBits[v >>> 5]! >>> (v & 31)) & 1) === 0
          )
            throw new Error(
              `rest-shape update part "${partId}" morph target "${delta.name}" carries nonzero normal delta at vertex ${v} outside the template CSR sparse morph support`,
            );
        }
      }
    }
  }
}

function hasNonzeroTriple(values: ArrayLike<number>, offset: number): boolean {
  const x: number = values[offset]!;
  const y: number = values[offset + 1]!;
  const z: number = values[offset + 2]!;
  return x !== 0 || y !== 0 || z !== 0;
}
