import type * as THREE from "three";

import type { IHiddenMesh } from "./IHiddenMesh";
import { POSE_HIDDEN_MESHES } from "./POSE_HIDDEN_MESHES";

/** Read a scene with the meshes shown that the pose pass hides. */
export function readShownScene<T>(scene: THREE.Scene, read: () => T): T {
  const hidden: readonly IHiddenMesh[] = POSE_HIDDEN_MESHES.get(scene) ?? [];
  const now: boolean[] = hidden.map(
    ({ mesh }: IHiddenMesh): boolean => mesh.visible,
  );
  try {
    for (const { mesh, visible } of hidden) mesh.visible = visible;
    return read();
  } finally {
    for (const [index, { mesh }] of hidden.entries())
      mesh.visible = now[index]!;
  }
}
