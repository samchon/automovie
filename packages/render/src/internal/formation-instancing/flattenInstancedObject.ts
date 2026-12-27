import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBakeFormationClipProps } from "../../scene/formation/IAutoMovieRenderBakeFormationClipProps";
import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import type { IRigPlaces } from "../skeletal-pose/IRigPlaces";
import type { IRiggedObject } from "../skeletal-pose/IRiggedObject";
import { RIG_PLACES } from "../skeletal-pose/RIG_PLACES";
import { prepareRestReading } from "../surface-marks/prepareRestReading";
import type { IInstancedModelRepresentation } from "./IInstancedModelRepresentation";
import { bakeFormationClip } from "./bakeFormationClip";
import { flattenRigidParts } from "./flattenRigidParts";

/**
 * Flatten one already-loaded generated or imported model prototype, and bake
 * any crowd motions from its links when `bake` carries motions.
 *
 * The merged geometry and any baked cycle textures are owned by the returned
 * representation. Its material objects remain borrowed from the supplied model
 * and retain the host's lifetime; flattening neither clones nor disposes those
 * materials, and baking restores the borrowed object to its exact rest pose.
 */
export function flattenInstancedObject(
  built: IAutoMovieRenderModelObject,
  owner: string = "Loaded instanced runtime model",
  path?: string,
  bake?: Pick<IAutoMovieRenderBakeFormationClipProps, "samples" | "motions">,
): IAutoMovieResult<
  IInstancedModelRepresentation,
  IAutoMovieConstraintError,
  IInstancedModelRepresentation | null
> {
  built.object.updateMatrixWorld(true);
  const parts: ReturnType<typeof collectSceneMeshes> = collectSceneMeshes(
    built.object,
  );
  const flattened: ReturnType<typeof flattenRigidParts> = flattenRigidParts(
    parts,
    owner,
    path,
    built.parts,
  );
  const errors: IAutoMovieConstraintError[] = flattened.success
    ? []
    : [...flattened.errors];
  if (flattened.value === null) return { success: false, value: null, errors };

  let cycle: IAutoMovieRenderFormationClip | null = null;
  if (bake?.motions?.length) {
    const root: IRiggedObject = built.object;
    const position: THREE.Vector3 = root.position.clone();
    const quaternion: THREE.Quaternion = root.quaternion.clone();
    const scale: THREE.Vector3 = root.scale.clone();
    const matrix: THREE.Matrix4 = root.matrix.clone();
    const visible: boolean = root.visible;
    const hadRigPlaces: boolean = Object.prototype.hasOwnProperty.call(
      root,
      RIG_PLACES,
    );
    const priorRigPlaces: IRigPlaces | undefined = root[RIG_PLACES];
    const priorChildren: ReadonlySet<THREE.Object3D> = new Set(root.children);
    const priorVisibility: Map<
      THREE.Object3D,
      { readonly visible: boolean; readonly hasHiddenMark: boolean; readonly hiddenMark: unknown }
    > = new Map();
    root.traverse((node: THREE.Object3D): void => {
      priorVisibility.set(node, {
        visible: node.visible,
        hasHiddenMark: Object.prototype.hasOwnProperty.call(
          node.userData,
          "automovieLooseHidden",
        ),
        hiddenMark: node.userData.automovieLooseHidden,
      });
    });
    const atRest: ReturnType<typeof prepareRestReading> =
      prepareRestReading(root);
    try {
      const baked: ReturnType<typeof bakeFormationClip> = atRest(() =>
        bakeFormationClip({
          built: { ...built, lights: [] },
          parts,
          samples: bake.samples,
          motions: bake.motions,
        }),
      );
      cycle = baked.value;
      if (!baked.success) errors.push(...baked.errors);
    } catch (error) {
      flattened.value.geometry.dispose();
      throw error;
    } finally {
      for (const child of [...root.children])
        if (!priorChildren.has(child)) {
          child.removeFromParent();
          if (
            "geometry" in child &&
            child.geometry instanceof THREE.BufferGeometry
          )
            child.geometry.dispose();
        }
      for (const [node, state] of priorVisibility) {
        node.visible = state.visible;
        if (state.hasHiddenMark)
          node.userData.automovieLooseHidden = state.hiddenMark;
        else delete node.userData.automovieLooseHidden;
      }
      root.position.copy(position);
      root.quaternion.copy(quaternion);
      root.scale.copy(scale);
      root.matrix.copy(matrix);
      root.visible = visible;
      if (hadRigPlaces) root[RIG_PLACES] = priorRigPlaces;
      else delete root[RIG_PLACES];
      root.updateMatrixWorld(true);
    }
  }

  const value: IInstancedModelRepresentation = { ...flattened.value, cycle };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
