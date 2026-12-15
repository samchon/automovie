import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  IAutoMovieExpression,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/IAutoMovieRenderModelObject";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { EXPRESSION_SINK_CHANNELS } from "./EXPRESSION_SINK_CHANNELS";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { applyExpressionMorphTargetsToMesh } from "./applyExpressionMorphTargetsToMesh";
import { layerVisemeWeights } from "./layerVisemeWeights";

/**
 * Prepare a bound scene-expression writer for a built model so repeated player
 * updates write morph target weights, invalidate skinned poses, and drive
 * expression sinks without re-traversing the scene hierarchy on every frame.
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
  target.object.traverse((object: THREE.Object3D): void => {
    if (isMesh(object)) meshes.push(object);
    if (isAutoMovieSkinnedMesh(object)) posedMeshes.push(object);
    else if (isSkinnedMesh(object)) foreignSkinnedMeshes.push(object);
  });
  const visemeTargets: boolean = target.visemeTargets === true;
  const expressionJoints: NonNullable<
    IAutoMovieRenderModelObject["expressionJoints"]
  > = target.expressionJoints ?? [];
  const visemeJoints: NonNullable<IAutoMovieRenderModelObject["visemeJoints"]> =
    target.visemeJoints ?? [];
  const sinks: NonNullable<IAutoMovieRenderModelObject["expressionTargets"]> =
    target.expressionTargets ?? [];

  return (
    expression: IAutoMovieExpression | null,
    visemes?: IAutoMovieHumanVisemeWeights,
  ): void => {
    const weights: Map<string, number> =
      AutoMovieCoreKinematics.expressionChannelWeights(expression);
    if (visemeTargets)
      for (const [
        name,
        weight,
      ] of AutoMovieCoreKinematics.visemeExpressionWeights(
        weights,
        visemes,
        expressionJoints,
        visemeJoints,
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

    for (let i: number = 0; i < sinks.length; ++i) {
      const sink = sinks[i]!;
      for (const name of EXPRESSION_SINK_CHANNELS)
        sink.setExpressionValue(name, 0);
      for (const [name, weight] of weights)
        sink.setExpressionValue(name, weight);
    }
  };
}
