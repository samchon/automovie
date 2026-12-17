import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  IAutoMovieExpression,
  IAutoMovieHumanVisemeWeights,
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

/**
 * Apply a sampled automovie expression to a viewer model.
 *
 * VRM-style expression targets receive preset and ARKit names directly.
 * Imported meshes with `morphTargetDictionary` receive exact or
 * case-insensitive matching names; generated primitive models simply no-op.
 * Skinned meshes then start a new pose revision, because morphs precede
 * skinning and move their bounds.
 *
 * Optional dialogue viseme weights layer over the authored expression: each
 * MPEG-4 viseme maps onto one of the five mouth presets, and the presets'
 * ARKit channels are summed by weight, so `{ aa: 0.5, O: 0.5 }` opens
 * `jawOpen` to 0.5 × 1 + 0.5 × 0.6 = 0.8. The mouth layer's channels replace
 * the authored values of the same channels.
 *
 * A model that carries `viseme_<name>` targets (`visemeTargets`) takes its
 * visemes' own shapes instead: each viseme weighs its target, 0 outside a
 * line, and the channels of the joints its visemes own yield by the speaking
 * share, so a held viseme alone sets the jaw and the tongue
 * (`AutoMovieCoreKinematics.visemeExpressionWeights`). Every other channel
 * keeps its authored weight.
 */
export function applySceneExpression(
  target: IAutoMovieRenderModelObject,
  expression: IAutoMovieExpression | null,
  visemes?: IAutoMovieHumanVisemeWeights,
): void {
  const weights: Map<string, number> =
    AutoMovieCoreKinematics.expressionChannelWeights(expression);
  if (target.visemeTargets === true)
    for (const [name, weight] of AutoMovieCoreKinematics.visemeExpressionWeights(
      weights,
      visemes,
      target.expressionJoints ?? [],
      target.visemeJoints ?? [],
    ))
      weights.set(name, weight);
  else if (visemes !== undefined) layerVisemeWeights(weights, visemes);
  // Write expression morph targets and invalidate skinned bounds in a single
  // scene traversal because morphs precede skinning.
  target.object.traverse((object: THREE.Object3D): void => {
    if (isMesh(object)) applyExpressionMorphTargetsToMesh(object, weights);
    if (isAutoMovieSkinnedMesh(object)) object.invalidatePose();
    else if (isSkinnedMesh(object)) PosedSkinnedMesh.clearBounds(object);
  });
  for (const sink of target.expressionTargets ?? []) {
    for (const name of EXPRESSION_SINK_CHANNELS)
      sink.setExpressionValue(name, 0);
    for (const [name, weight] of weights) sink.setExpressionValue(name, weight);
  }
}
