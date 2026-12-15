import type { IAutoMovieMeshRayQueryOptions } from "@automovie/interface";
import * as THREE from "three";

/** Three swaps winding when a world transform mirrors the mesh. */
export function inspectionRayOptions(
  materials: readonly Pick<THREE.Material, "side">[],
  mirrored: boolean,
): IAutoMovieMeshRayQueryOptions {
  return {
    acceptTriangle: (triangle: number, frontFacing: boolean): boolean => {
      const side: THREE.Side = materials[triangle]!.side;
      return side === THREE.DoubleSide ||
        (side === THREE.FrontSide) === (frontFacing !== mirrored);
    },
  };
}
