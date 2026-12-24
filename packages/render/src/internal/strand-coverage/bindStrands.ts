import type * as THREE from "three";

import type { IAutoMovieRenderStrandsObject } from "../../scene/mesh/IAutoMovieRenderStrandsObject";
import type { IStrandLook } from "./IStrandLook";
import type { IStrands } from "./IStrands";
import { MESH_STRANDS } from "./MESH_STRANDS";

/**
 * Bind a mesh as strands for every later beauty picture.
 *
 * @throws {Error} For a mesh that is bound already.
 */
export function bindStrands(mesh: THREE.Mesh): IAutoMovieRenderStrandsObject {
  if (MESH_STRANDS.has(mesh))
    throw new Error(`Strands "${mesh.name}" are bound already`);
  const strands: IStrands = {
    width: 1,
    looks: new Map<THREE.Material, IStrandLook>(),
  };
  MESH_STRANDS.set(mesh, strands);
  return {
    get width(): number {
      return strands.width;
    },
    set width(value: number) {
      if (value > 0 && value < Infinity) strands.width = value;
      else
        throw new RangeError(`Expected a positive width factor, got ${value}.`);
    },
    dispose(): void {
      if (MESH_STRANDS.get(mesh) === strands) MESH_STRANDS.delete(mesh);
      for (const look of [...strands.looks.values()]) look.dispose();
    },
  };
}
