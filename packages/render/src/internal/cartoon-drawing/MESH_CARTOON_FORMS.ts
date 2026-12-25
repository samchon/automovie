import type * as THREE from "three";

import type { IAutoMovieRenderCartoonForm } from "../../scene/mesh/IAutoMovieRenderCartoonForm";
import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/** What the makers of meshes said of how a cartoon draws them. */
export const MESH_CARTOON_FORMS: ISymbolSlot<
  THREE.Mesh,
  IAutoMovieRenderCartoonForm
> = createSymbolSlot("automovieMeshCartoonForms");
