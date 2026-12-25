import type * as THREE from "three";

import { isMesh } from "../three-kinds/isMesh";

/** The meshes of a part without those of the parts below it. */
export function meshesOf(
  part: THREE.Object3D | undefined,
  parts: ReadonlySet<THREE.Object3D>,
): readonly THREE.Mesh[] {
  if (!part) return [];
  return [
    ...(isMesh(part) ? [part] : []),
    ...part.children.filter((child): boolean => !parts.has(child)).flatMap((
      child,
    ): readonly THREE.Mesh[] => meshesOf(child, parts)),
  ];
}
