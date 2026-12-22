import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
import type {
  IAutoMovieExpression,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ICompiledMorphDictionary } from "./ICompiledMorphDictionary";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { writeExpressionWeights } from "./writeExpressionWeights";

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
  author: Pick<IAutoMovieCompilerMotion["author"], "expression">,
  target: IAutoMovieRenderModelObject,
): (
  expression: IAutoMovieExpression | null,
  visemes?: IAutoMovieHumanVisemeWeights,
  voiceEffort?: number,
) => void {
  const meshes: THREE.Mesh[] = [];
  const posedMeshes: PosedSkinnedMesh[] = [];
  const foreignSkinnedMeshes: THREE.SkinnedMesh[] = [];
  const compiledDictionaries: Map<THREE.Mesh, ICompiledMorphDictionary> =
    new Map();
  let boundObject: THREE.Group | null = null;

  function indexHierarchy(root: THREE.Group): void {
    meshes.length = 0;
    posedMeshes.length = 0;
    foreignSkinnedMeshes.length = 0;
    compiledDictionaries.clear();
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
    voiceEffort?: number,
  ): void => {
    if (target.object !== boundObject) indexHierarchy(target.object);

    const result: ReturnType<typeof author.expression> = author.expression({
      expression,
      ...(visemes === undefined ? {} : { visemes }),
      ...(voiceEffort === undefined ? {} : { voiceEffort }),
      visemeTargets: target.visemeTargets === true,
      ...(target.facialChannels && { facialChannels: target.facialChannels }),
      ...(target.expressionJoints && { expressionJoints: target.expressionJoints }),
      ...(target.visemeJoints && { visemeJoints: target.visemeJoints }),
    });
    if (!result.success)
      throw new Error(result.errors.map((error) => error.reason).join(" "), { cause: result.errors });
    writeExpressionWeights(target, meshes, result.value, compiledDictionaries);

    // Morphs precede skinning, so a skinned mesh's bounds follow the new weights.
    for (let i: number = 0; i < posedMeshes.length; ++i)
      posedMeshes[i]!.invalidatePose();
    for (let i: number = 0; i < foreignSkinnedMeshes.length; ++i)
      PosedSkinnedMesh.clearBounds(foreignSkinnedMeshes[i]!);
  };
}
