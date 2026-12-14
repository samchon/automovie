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
import { invalidateSkinnedPose } from "../skeletal-pose/invalidateSkinnedPose";
import { readHelperSkinBone } from "../skeletal-pose/readHelperSkinBone";
import { writeRestBoneInverses } from "../skeletal-pose/writeRestBoneInverses";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapeRig } from "./IPreparedShapeRig";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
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
  const restByBone: Map<AutoMovieHumanoidBone, IAutoMovieTransform> | null =
    rig === null
      ? null
      : new Map(
          rig.skeleton.bones.map(
            (
              b: IAutoMovieBone,
            ): [AutoMovieHumanoidBone, IAutoMovieTransform] => [b.bone, b.rest],
          ),
        );
  let activeRestFrames:
    | Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>>
    | undefined;
  const normalScratchByPart: Map<string, Float64Array> = new Map();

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
    if (shape.restFrames !== undefined && rig === null)
      throw new Error(
        "rest-shape update carries clinical rest frames, but the model has no skeleton",
      );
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
        validateMorphDeltas(id, part, deltas);
      }
    }

    let rewritten: boolean = false;
    if (shape.restTransforms !== undefined || shape.restFrames !== undefined) {
      if (shape.restFrames !== undefined) activeRestFrames = shape.restFrames;
      rewriteRig(
        rig!,
        restByBone!,
        shape.restTransforms ?? {},
        activeRestFrames,
      );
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
        part.contact?.(positions, written);
        rewritten = true;
      }
    if (shape.morphDeltas !== undefined)
      for (const [id, deltas] of shape.morphDeltas) {
        const part: IPreparedShapePart = parts.get(id)!;
        writeShapeMorphDeltas(part, deltas, owned, ownedMorphLayouts);
        rewritten = true;
      }
    if (rewritten) invalidateSkinnedPose(root);
  };

  function rewriteRig(
    target: IPreparedShapeRig,
    rests: Map<AutoMovieHumanoidBone, IAutoMovieTransform>,
    restTransforms: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieTransform>
    >,
    restFrames?: Readonly<
      Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    >,
  ): void {
    // The rest translation is the bone's persistent local position; poses
    // never rewrite it. Rotations stay with the live pose until `applyPose`.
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
      rests.set(bone, rest);
    }
    const restLocals: Map<THREE.Object3D, IAutoMovieTransform> = new Map();
    for (const [bone, object] of target.bones) {
      const rest: IAutoMovieTransform | undefined = rests.get(bone);
      if (rest !== undefined) restLocals.set(object, rest);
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
    writeRestBoneInverses(root, restLocals, target.skeletons);
    // Patch from the accumulated rests, so bones an earlier update moved keep
    // their new frames when a later update moves others.
    const patched: IAutoMovieSkeleton = {
      ...target.skeleton,
      bones: target.skeleton.bones.map((b: IAutoMovieBone): IAutoMovieBone => {
        const rest: IAutoMovieTransform = rests.get(b.bone) ?? b.rest;
        return rest === b.rest ? b : { ...b, rest };
      }),
    };
    target.rebind(patched, restFrames);
  }
}

function validateMorphDeltas(
  partId: string,
  part: IPreparedShapePart,
  deltas: readonly IAutoMovieRenderShapeMorphDelta[],
): void {
  for (const delta of deltas) {
    if (!part.targetNames.has(delta.name))
      throw new Error(
        `rest-shape update part "${partId}" references missing morph target "${delta.name}"`,
      );
    const expected: number =
      delta.indices === undefined || delta.indices === null
        ? 3 * part.vertices
        : 3 * delta.indices.length;
    if (delta.positions.length !== expected)
      throw new Error(
        `rest-shape update part "${partId}" morph target "${delta.name}" carries ${delta.positions.length} position delta components, expected ${expected}`,
      );
    if (
      delta.normals !== undefined &&
      delta.normals !== null &&
      delta.normals.length !== expected
    )
      throw new Error(
        `rest-shape update part "${partId}" morph target "${delta.name}" carries ${delta.normals.length} normal delta components, expected ${expected}`,
      );
  }
}
