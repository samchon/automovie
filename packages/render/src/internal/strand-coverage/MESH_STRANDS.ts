import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IStrands } from "./IStrands";

/** The meshes bound as strands. */
export const MESH_STRANDS: ISymbolSlot<THREE.Mesh, IStrands> =
  createSymbolSlot("automovieMeshStrands");
