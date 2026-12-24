import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { EXPRESSION_SINK_CHANNELS } from "./EXPRESSION_SINK_CHANNELS";
import type { ICompiledMorphDictionary } from "./ICompiledMorphDictionary";
import { applyExpressionMorphTargetsToMesh } from "./applyExpressionMorphTargetsToMesh";

/** Write compiler channels to the bound meshes and current external sinks. */
export function writeExpressionWeights(
  target: IAutoMovieRenderModelObject,
  meshes: readonly THREE.Mesh[],
  weights: ReadonlyMap<string, number>,
  compiled?: Map<THREE.Mesh, ICompiledMorphDictionary>,
): void {
  for (const mesh of meshes)
    applyExpressionMorphTargetsToMesh(mesh, weights, compiled);
  for (const sink of target.expressionTargets ?? []) {
    for (const name of EXPRESSION_SINK_CHANNELS)
      sink.setExpressionValue(name, 0);
    for (const [name, weight] of weights) sink.setExpressionValue(name, weight);
  }
}
