import { AutoMovieGeometrySemanticMaskOperations } from "@automovie/geometry";
import type { IAutoMovieSemanticMaskEntry } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderSemanticMask } from "../../scene/viewer/AutoMovieRenderSemanticMask";
import { SCENE_NODE_IDS } from "./SCENE_NODE_IDS";

/**
 * Objects whose whole subtree belongs to one entry.
 *
 * An object belongs to the entry of the declared node it was built for, or of
 * the node its name states. The order of the scene's children says nothing.
 */
export function maskRoots(
  props: Pick<AutoMovieRenderSemanticMask.IApplyProps, "scene" | "mask">,
): Map<THREE.Object3D, IAutoMovieSemanticMaskEntry> {
  const byNode: ReturnType<
    typeof AutoMovieGeometrySemanticMaskOperations.semanticMaskNodeIndex
  > = AutoMovieGeometrySemanticMaskOperations.semanticMaskNodeIndex(
    props.mask,
  );
  const roots: Map<THREE.Object3D, IAutoMovieSemanticMaskEntry> = new Map();
  props.scene.traverse((object: THREE.Object3D): void => {
    const entry: IAutoMovieSemanticMaskEntry | undefined = byNode.get(
      SCENE_NODE_IDS.get(object) ?? object.name,
    );
    if (entry !== undefined) roots.set(object, entry);
  });
  return roots;
}
