import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/** The declared node that each object was built for. An object without one answers to its name. */
export const SCENE_NODE_IDS: ISymbolSlot<THREE.Object3D, string> =
  createSymbolSlot("automovieSceneNodeIds");
