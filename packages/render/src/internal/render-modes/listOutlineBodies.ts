import * as THREE from "three";

import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import type { IOutlineBody } from "./IOutlineBody";

/**
 * List the meshes of a scene that wears `makeOutlineBodyMaterial` by their
 * numbers from the lowest on, each number once with the mesh it was given to.
 */
export function listOutlineBodies(scene: THREE.Scene): IOutlineBody[] {
  const bodies: Map<number, IOutlineBody> = new Map();
  for (const mesh of collectSceneMeshes(scene)) {
    const first: number | undefined = (
      [mesh.material].flat()[0] as THREE.ShaderMaterial | undefined
    )?.uniforms?.uBody?.value;
    if (first !== undefined && !bodies.has(first))
      bodies.set(first, { mesh, first });
  }
  return [...bodies.values()].sort((a, b): number => a.first - b.first);
}
