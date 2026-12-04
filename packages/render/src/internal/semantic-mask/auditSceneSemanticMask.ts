import type { IAutoMovieSemanticMaskCoverage } from "@automovie/interface";
import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import { maskRoots } from "./maskRoots";
import { nearest } from "./nearest";
import { unresolvedOf } from "./unresolvedOf";
import type { AutoMovieRenderSemanticMask } from "../../scene/AutoMovieRenderSemanticMask";

/**
 * Join a supplied palette to assembled scene roots in both directions without
 * painting or mutating the scene. Unresolved lists drawable entries with no
 * claimed object root; unaddressed counts Mesh objects lacking a nearest
 * semantic owner, including hidden geometry. Ownership-only room/opening/slot
 * entries do not require their own drawable. Empty unresolved establishes root
 * membership, while actual visibility, submission and pixels remain separate
 * observations; a cached build audit needs renewal after relevant graph
 * changes.
 */
export function auditSceneSemanticMask(props: AutoMovieRenderSemanticMask.IAuditSceneProps): IAutoMovieSemanticMaskCoverage {
  const roots: ReturnType<typeof maskRoots> = maskRoots(props);
  let unaddressed: number = 0;
  props.scene.traverse((object: THREE.Object3D): void => {
    if (!AutoMovieRenderThreeKind.isMesh(object)) return;
    if (nearest(object, roots) === undefined) ++unaddressed;
  });
  return { unresolved: unresolvedOf(props.mask, roots), unaddressed };
}
