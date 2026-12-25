import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IHiddenMesh } from "./IHiddenMesh";

/**
 * The meshes the pose pass hides in a scene it is applied to, with what the
 * production had shown, for what still asks which surfaces are drawn.
 */
export const POSE_HIDDEN_MESHES: ISymbolSlot<
  THREE.Scene,
  readonly IHiddenMesh[]
> = createSymbolSlot("automoviePoseHiddenMeshes");
