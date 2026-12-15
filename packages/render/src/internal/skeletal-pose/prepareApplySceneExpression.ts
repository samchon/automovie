import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  IAutoMovieExpression,
  IAutoMovieExpressionJoint,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { EXPRESSION_SINK_CHANNELS } from "./EXPRESSION_SINK_CHANNELS";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { applyExpressionMorphTargetsToMesh } from "./applyExpressionMorphTargetsToMesh";
import { layerVisemeWeights } from "./layerVisemeWeights";

const EMPTY_EXPRESSION_JOINTS: readonly IAutoMovieExpressionJoint[] = [];
const EMPTY_VISEME_JOINTS: readonly IAutoMovieVisemeJoint[] = [];

/**
 * Prepare a bound scene-expression writer for a built model so repeated player
 * updates write morph target weights, invalidate skinned poses, and drive
 * expression sinks without re-traversing the scene hierarchy on every frame.
 *
 * Mutable fields on `target` (`expressionTargets`, `visemeTargets`,
 * `expressionJoints`, `visemeJoints`) are read live in O(1) on each call so
 * replacing or removing sinks or toggling viseme routing takes effect
 * immediately with zero extra traversals. Replacing `target.object` triggers a
 * single re-index of the new root; within a fixed `target.object`, the
 * descendant mesh hierarchy is assumed fixed, matching
 * {@link prepareRebindableApplyPose}.
 */
export function prepareApplySceneExpression(
  target: IAutoMovieRenderModelObject,
): (
  expression: IAutoMovieExpression | null,
  visemes?: IAutoMovieHumanVisemeWeights,
) => void {
  const meshes: THREE.Mesh[] = [];
  const posedMeshes: PosedSkinnedMesh[] = [];
  const foreignSkinnedMeshes: THREE.SkinnedMesh[] = [];
  let boundObject: THREE.Group | null = null;

  function indexHierarchy(root: THREE.Group): void {
    meshes.length = 0;
    posedMeshes.length = 0;
    foreignSkinnedMeshes.length = 0;
    root.traverse((object: THREE.Object3D): void => {
      if (isMesh(object)) meshes.push(object);
      if (isAutoMovieSkinnedMesh(object)) posedMeshes.push(object);
      else if (isSkinnedMesh(object)) foreignSkinnedMeshes.push(object);
    });
    boundObject = root;
  }

  indexHierarchy(target.object);

  return (
    expression: IAutoMovieExpression | null,
    visemes?: IAutoMovieHumanVisemeWeights,
  ): void => {
    if (target.object !== boundObject) indexHierarchy(target.object);

    const weights: Map<string, number> =
      AutoMovieCoreKinematics.expressionChannelWeights(expression);
    if (target.visemeTargets === true)
      for (const [
        name,
        weight,
      ] of AutoMovieCoreKinematics.visemeExpressionWeights(
        weights,
        visemes,
        target.expressionJoints ?? EMPTY_EXPRESSION_JOINTS,
        target.visemeJoints ?? EMPTY_VISEME_JOINTS,
      ))
        weights.set(name, weight);
    else if (visemes !== undefined) layerVisemeWeights(weights, visemes);

    for (let i: number = 0; i < meshes.length; ++i)
      applyExpressionMorphTargetsToMesh(meshes[i]!, weights);

    // Morphs precede skinning, so a skinned mesh's bounds follow the new weights.
    for (let i: number = 0; i < posedMeshes.length; ++i)
      posedMeshes[i]!.invalidatePose();
    for (let i: number = 0; i < foreignSkinnedMeshes.length; ++i)
      PosedSkinnedMesh.clearBounds(foreignSkinnedMeshes[i]!);

    const sinks: IAutoMovieRenderModelObject["expressionTargets"] =
      target.expressionTargets;
    if (sinks !== undefined) {
      for (let i: number = 0; i < sinks.length; ++i) {
        const sink = sinks[i]!;
        for (const name of EXPRESSION_SINK_CHANNELS)
          sink.setExpressionValue(name, 0);
        for (const [name, weight] of weights)
          sink.setExpressionValue(name, weight);
      }
    }
  };
}
